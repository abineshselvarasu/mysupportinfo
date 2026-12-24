"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play, RotateCw, Download, Upload, Activity, Waves, ChevronRight, ArrowRight, Server, Wifi, Trash2, AlertTriangle } from "lucide-react";
import { BufferbloatEngine, SpeedTestError, type EngineSample, type TestResult } from "@/lib/bufferbloat-engine";
import { fetchNetworkDiagnostics } from "@/lib/network-detect";
import DiagnosticFaqSection from "@/components/ui/DiagnosticFaqSection";
import { SPEEDTEST_FAQS } from "@/lib/speedtest-content";

type Phase = "idle" | "ping" | "download" | "upload" | "finishing" | "done" | "failed";

interface HistoryEntry {
    t: number;
    down: number;
    up: number;
    ping: number;
    jitter: number;
}

const HISTORY_KEY = "msi_speedtest_history_v1";
const HISTORY_MAX = 10;

/** Gauge marks, evenly spaced, so slow and fast connections both move the needle visibly. */
const SCALE = [0, 1, 5, 10, 20, 30, 50, 75, 100, 250, 500, 1000];
const ARC_START = 135; // degrees, clockwise from the right-hand side
const ARC_SWEEP = 270;
const CX = 150;
const CY = 150;
const R = 118;

/** Vercel edge locations, from the first part of the x-vercel-id response header. */
const EDGE_CITIES: Record<string, string> = {
    arn1: "Stockholm", bom1: "Mumbai", cdg1: "Paris", cle1: "Cleveland", cpt1: "Cape Town", dub1: "Dublin",
    dxb1: "Dubai", fra1: "Frankfurt", gru1: "São Paulo", hkg1: "Hong Kong", hnd1: "Tokyo", iad1: "Washington, D.C.",
    icn1: "Seoul", kix1: "Osaka", lhr1: "London", pdx1: "Portland", sfo1: "San Francisco", sin1: "Singapore",
    syd1: "Sydney", yul1: "Montréal",
};

function scaleFraction(mbps: number): number {
    if (!(mbps > 0)) return 0;
    const top = SCALE[SCALE.length - 1];
    if (mbps >= top) return 1;
    const i = SCALE.findIndex((mark) => mark > mbps) - 1;
    const within = (mbps - SCALE[i]) / (SCALE[i + 1] - SCALE[i]);
    return (i + within) / (SCALE.length - 1);
}

function pointAt(angleDeg: number, radius: number): { x: number; y: number } {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) };
}

function arcPath(fraction: number): string {
    const sweep = Math.max(0.0001, fraction) * ARC_SWEEP;
    const start = pointAt(ARC_START, R);
    const end = pointAt(ARC_START + sweep, R);
    return `M ${start.x} ${start.y} A ${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${end.x} ${end.y}`;
}

function formatMbps(mbps: number): string {
    if (!(mbps > 0)) return "0";
    return mbps < 10 ? mbps.toFixed(1) : String(Math.round(mbps));
}

function phaseOf(sample: EngineSample | null): Phase {
    if (!sample || (sample.progress < 50 && sample.download <= 0)) return "ping";
    if (sample.progress < 50) return "download";
    if (sample.progress < 80) return "upload";
    return "finishing";
}

const PHASE_LABEL: Record<Phase, string> = {
    idle: "Ready",
    ping: "Measuring ping",
    download: "Download",
    upload: "Upload",
    finishing: "Finishing",
    done: "Completed",
    failed: "Not completed",
};

export default function SpeedTestPage() {
    const [phase, setPhase] = useState<Phase>("idle");
    const [sample, setSample] = useState<EngineSample | null>(null);
    const [result, setResult] = useState<TestResult | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [provider, setProvider] = useState<string | null>(null);
    const [server, setServer] = useState<string | null>(null);
    const engineRef = useRef<BufferbloatEngine | null>(null);

    useEffect(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
            if (Array.isArray(saved)) setHistory(saved.slice(0, HISTORY_MAX));
        } catch {
            // Unreadable history is ignored
        }

        let cancelled = false;
        fetchNetworkDiagnostics()
            .then((info) => {
                if (cancelled) return;
                const place = [info.city, info.country].filter(Boolean).join(", ");
                setProvider(info.ispName && info.ispName !== "Unknown ISP" ? `${info.ispName}${place ? ` · ${place}` : ""}` : "Unknown provider");
            })
            .catch(() => !cancelled && setProvider("Unknown provider"));

        fetch(`/speedtest/ping.txt?server=${Date.now()}`, { cache: "no-store" })
            .then((res) => {
                if (cancelled) return;
                const code = (res.headers.get("x-vercel-id") || "").split("::")[0];
                setServer(EDGE_CITIES[code] ? `${EDGE_CITIES[code]} (nearest MySupportInfo server)` : "Nearest MySupportInfo server");
            })
            .catch(() => !cancelled && setServer("Nearest MySupportInfo server"));

        return () => {
            cancelled = true;
            engineRef.current?.abort();
            engineRef.current = null;
        };
    }, []);

    const isRunning = phase === "ping" || phase === "download" || phase === "upload" || phase === "finishing";

    const startTest = async () => {
        engineRef.current?.abort();
        setResult(null);
        setErrorMessage(null);
        setSample(null);
        setPhase("ping");

        const engine = new BufferbloatEngine((data) => {
            setSample(data);
            setPhase(phaseOf(data));
        });
        engineRef.current = engine;
        try {
            const data = await engine.runTest();
            if (engineRef.current !== engine) return;
            setResult(data);
            setPhase("done");
            const entry: HistoryEntry = { t: Date.now(), down: data.download, up: data.upload, ping: data.idlePing, jitter: data.idleJitter };
            setHistory((prev) => {
                const next = [entry, ...prev].slice(0, HISTORY_MAX);
                try {
                    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
                } catch {
                    // Storage full or blocked: the result still shows
                }
                return next;
            });
        } catch (err) {
            if (engineRef.current !== engine) return;
            setPhase("failed");
            setErrorMessage(err instanceof SpeedTestError ? err.message : "Something went wrong while running the test.");
        }
    };

    const clearHistory = () => {
        setHistory([]);
        try {
            localStorage.removeItem(HISTORY_KEY);
        } catch {
            // Nothing to clear
        }
    };

    // The needle follows the live speed of the phase that is running
    const gaugeMbps = phase === "download" ? sample?.download ?? 0 : phase === "upload" ? sample?.upload ?? 0 : 0;
    const fraction = scaleFraction(gaugeMbps);
    const needle = pointAt(ARC_START + fraction * ARC_SWEEP, R - 30);
    const centerValue = phase === "ping" ? (sample?.latency ? String(Math.round(sample.latency)) : "–") : formatMbps(gaugeMbps);
    const centerUnit = phase === "ping" ? "ms" : "Mbps";

    const downloadValue = result ? result.download : phase === "download" || phase === "upload" || phase === "finishing" ? sample?.download ?? 0 : null;
    const uploadValue = result ? result.upload : phase === "upload" || phase === "finishing" ? sample?.upload ?? 0 : null;

    const stats = [
        { label: "Download", unit: "Mbps", icon: Download, value: downloadValue === null ? null : formatMbps(downloadValue), active: phase === "download" },
        { label: "Upload", unit: "Mbps", icon: Upload, value: uploadValue === null ? null : formatMbps(uploadValue), active: phase === "upload" },
        { label: "Ping", unit: "ms", icon: Activity, value: result ? String(result.idlePing) : phase === "ping" && sample?.latency ? String(Math.round(sample.latency)) : null, active: phase === "ping" },
        { label: "Jitter", unit: "ms", icon: Waves, value: result ? String(result.idleJitter) : null, active: false },
    ];

    return (
        <div className="bg-canvas text-ink pb-20">
            <div className="max-w-site mx-auto px-5 sm:px-6 pt-8 pb-10 space-y-12">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-muted">
                    <Link href="/" className="hover:text-ink transition-colors">Overview</Link>
                    <ChevronRight size={14} aria-hidden="true" />
                    <span className="text-ink font-semibold" aria-current="page">Speed Test</span>
                </nav>

                <div className="max-w-3xl space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary-ink">Download, Upload, Ping &amp; Jitter</p>
                    <h1 className="text-fluid-hero font-extrabold text-ink tracking-tight leading-tight">Internet Speed Test</h1>
                    <p className="text-fluid-lead text-muted leading-relaxed">
                        Check how fast your connection really is, right in your browser. No app, no sign-up, and your results stay on this device.
                    </p>
                </div>

                <section aria-label="Speed test" className="bg-surface border border-line rounded-2xl p-6 sm:p-10">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                        {/* Gauge */}
                        <div className="lg:col-span-6 flex flex-col items-center gap-6">
                            <div className="relative w-full max-w-[340px] aspect-square">
                                <svg viewBox="0 0 300 300" className="w-full h-full" aria-hidden="true">
                                    <path d={arcPath(1)} fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" className="text-well" />
                                    {fraction > 0 && (
                                        <path
                                            d={arcPath(fraction)}
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="18"
                                            strokeLinecap="round"
                                            className={`${phase === "upload" ? "text-secondary" : "text-primary"} transition-all duration-200 ease-out`}
                                        />
                                    )}
                                    {SCALE.map((mark, i) => {
                                        const angle = ARC_START + (i / (SCALE.length - 1)) * ARC_SWEEP;
                                        const p = pointAt(angle, R - 30);
                                        return (
                                            <text key={mark} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" className="fill-current text-muted" fontSize="10" fontFamily="ui-monospace, monospace">
                                                {mark}
                                            </text>
                                        );
                                    })}
                                    {(phase === "download" || phase === "upload") && (
                                        <>
                                            <line x1={CX} y1={CY} x2={needle.x} y2={needle.y} stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-ink transition-all duration-200 ease-out" />
                                            <circle cx={CX} cy={CY} r="6" className="fill-current text-ink" />
                                        </>
                                    )}
                                </svg>
                                <div className="absolute inset-x-0 bottom-[14%] flex flex-col items-center" aria-live="polite">
                                    <span className="text-xs font-bold uppercase tracking-wider text-muted">{PHASE_LABEL[phase]}</span>
                                    {phase === "done" && result && (
                                        <span className="font-mono font-extrabold text-ink text-4xl leading-tight tabular-nums">
                                            {formatMbps(result.download)}
                                            <span className="text-sm font-bold text-muted ml-1">Mbps down</span>
                                        </span>
                                    )}
                                    {isRunning && (
                                        <span className="font-mono font-extrabold text-ink text-4xl leading-tight tabular-nums">
                                            {centerValue}
                                            <span className="text-sm font-bold text-muted ml-1">{centerUnit}</span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={startTest}
                                disabled={isRunning}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-10 py-3.5 bg-primary text-foreground font-bold text-base rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {isRunning ? <RotateCw size={18} className="animate-spin" aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                                <span>{isRunning ? "Testing…" : result || errorMessage ? "Test Again" : "Start Speed Test"}</span>
                            </button>
                        </div>

                        {/* Results */}
                        <div className="lg:col-span-6 space-y-6">
                            <div className="grid grid-cols-2 gap-px bg-line border border-line rounded-xl overflow-hidden">
                                {stats.map((stat) => (
                                    <div key={stat.label} className={`p-5 ${stat.active ? "bg-well/60" : "bg-surface"}`}>
                                        <div className="flex items-center gap-2 text-xs font-bold text-muted">
                                            <stat.icon size={15} aria-hidden="true" />
                                            <span>{stat.label}</span>
                                        </div>
                                        <p className="mt-2 font-mono font-extrabold text-ink text-3xl tabular-nums">
                                            {stat.value ?? "–"}
                                            <span className="text-sm font-bold text-muted ml-1.5">{stat.unit}</span>
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="border border-line rounded-xl divide-y divide-line">
                                <div className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                                    <span className="text-muted">Ping while downloading</span>
                                    <span className="font-mono font-bold text-ink">{result ? `${result.idlePing + result.downloadBloat} ms` : "–"}</span>
                                </div>
                                <div className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                                    <span className="text-muted">Ping while uploading</span>
                                    <span className="font-mono font-bold text-ink">{result ? `${result.idlePing + result.uploadBloat} ms` : "–"}</span>
                                </div>
                                <div className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                                    <span className="text-muted">Lag under load (bufferbloat)</span>
                                    {result ? (
                                        <Link href="/bufferbloat" className="font-bold text-secondary-ink hover:underline underline-offset-2">
                                            Grade {result.grade} (+{result.latency} ms)
                                        </Link>
                                    ) : (
                                        <span className="font-mono font-bold text-ink">–</span>
                                    )}
                                </div>
                            </div>

                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                <div className="flex items-start gap-3">
                                    <Wifi size={18} className="text-muted mt-0.5 flex-shrink-0" aria-hidden="true" />
                                    <div>
                                        <dt className="text-xs font-bold text-muted">Your provider</dt>
                                        <dd className="text-ink font-semibold">{provider ?? "Looking up…"}</dd>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <Server size={18} className="text-muted mt-0.5 flex-shrink-0" aria-hidden="true" />
                                    <div>
                                        <dt className="text-xs font-bold text-muted">Test server</dt>
                                        <dd className="text-ink font-semibold">{server ?? "Looking up…"}</dd>
                                    </div>
                                </div>
                            </dl>

                            {errorMessage && (
                                <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-ink leading-relaxed">
                                    <AlertTriangle size={16} className="text-red-700 dark:text-red-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
                                    <p>
                                        <strong className="font-bold">Test not completed.</strong> {errorMessage} Check your connection, then try again.
                                    </p>
                                </div>
                            )}

                            {result && !result.saturated && (
                                <p className="text-xs text-muted leading-relaxed border-l-2 border-line-strong pl-3">
                                    Your speed was still rising when the test ended, so your connection may be faster than shown. Pause other downloads and test again.
                                </p>
                            )}
                        </div>
                    </div>
                </section>

                {history.length > 0 && (
                    <section aria-labelledby="history-heading" className="space-y-4">
                        <div className="flex items-center justify-between gap-4">
                            <h2 id="history-heading" className="text-fluid-h2 font-bold text-ink">Your Recent Results</h2>
                            <button type="button" onClick={clearHistory} className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink transition-colors cursor-pointer">
                                <Trash2 size={14} aria-hidden="true" />
                                Clear history
                            </button>
                        </div>
                        <div className="bg-surface border border-line rounded-2xl overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-xs text-muted border-b border-line">
                                        <th scope="col" className="px-5 py-3 font-bold">Date</th>
                                        <th scope="col" className="px-5 py-3 font-bold text-right">Download</th>
                                        <th scope="col" className="px-5 py-3 font-bold text-right">Upload</th>
                                        <th scope="col" className="px-5 py-3 font-bold text-right">Ping</th>
                                        <th scope="col" className="px-5 py-3 font-bold text-right">Jitter</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {history.map((entry) => (
                                        <tr key={entry.t}>
                                            <td className="px-5 py-3 text-ink whitespace-nowrap">
                                                {new Date(entry.t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                                            </td>
                                            <td className="px-5 py-3 text-right font-mono text-ink">{formatMbps(entry.down)} Mbps</td>
                                            <td className="px-5 py-3 text-right font-mono text-ink">{formatMbps(entry.up)} Mbps</td>
                                            <td className="px-5 py-3 text-right font-mono text-ink">{entry.ping} ms</td>
                                            <td className="px-5 py-3 text-right font-mono text-ink">{entry.jitter} ms</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="text-xs text-muted">Saved only in this browser. Nothing is sent to MySupportInfo.</p>
                    </section>
                )}

                <DiagnosticFaqSection title="Speed Test Questions & Answers" items={SPEEDTEST_FAQS} />

                <section className="bg-brand text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                        <h2 className="text-xl font-bold">Fast connection, but games still lag?</h2>
                        <p className="text-sm text-white/80 leading-relaxed">
                            Speed is only half the story. The Bufferbloat Test shows whether your router adds delay when the line is busy, and how to fix it.
                        </p>
                    </div>
                    <Link href="/bufferbloat" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-foreground font-bold text-sm rounded-xl hover:bg-primary-dark transition-colors flex-shrink-0">
                        Run the Bufferbloat Test
                        <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                </section>
            </div>
        </div>
    );
}
