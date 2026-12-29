"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play, Square, Download, Upload, Activity, Waves, ChevronRight, ArrowRight, Server, Wifi, Trash2, AlertTriangle } from "lucide-react";
import { BufferbloatEngine, SpeedTestError, type EngineSample, type TestResult } from "@/lib/bufferbloat-engine";
import { fetchNetworkDiagnostics } from "@/lib/network-detect";
import DiagnosticFaqSection from "@/components/ui/DiagnosticFaqSection";
import { SPEEDTEST_FAQS } from "@/lib/speedtest-content";
import SpeedGauge, { type GaugeTone } from "@/components/speedtest/SpeedGauge";
import StepTracker, { type StepKey } from "@/components/speedtest/StepTracker";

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


/** Cloudflare data centres, from the airport code at the end of the cf-ray response header. */
const EDGE_CITIES: Record<string, string> = {
    AMD: "Ahmedabad", AMS: "Amsterdam", ARN: "Stockholm", ATL: "Atlanta", BLR: "Bengaluru", BOM: "Mumbai",
    CCU: "Kolkata", CDG: "Paris", CMB: "Colombo", CPT: "Cape Town", DEL: "New Delhi", DFW: "Dallas",
    DUB: "Dublin", DXB: "Dubai", EWR: "Newark", FRA: "Frankfurt", GRU: "São Paulo", HKG: "Hong Kong",
    HYD: "Hyderabad", IAD: "Washington, D.C.", ICN: "Seoul", JNB: "Johannesburg", KIX: "Osaka", KUL: "Kuala Lumpur",
    LAX: "Los Angeles", LHR: "London", MAA: "Chennai", MAD: "Madrid", MEL: "Melbourne", MIA: "Miami",
    MXP: "Milan", NRT: "Tokyo", ORD: "Chicago", PDX: "Portland", SEA: "Seattle", SFO: "San Francisco",
    SIN: "Singapore", SJC: "San Jose", SYD: "Sydney", YUL: "Montréal", YYZ: "Toronto",
};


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

/** Rough length of each step in seconds, for the time-left estimate. */
const STEP_SECONDS = { ping: 2, download: 6, upload: 5, finishing: 1 };

const STEP_OF: Partial<Record<Phase, StepKey>> = { ping: "ping", download: "download", upload: "upload", finishing: "done" };

/** How far the running step is, from the engine's overall progress (download 0-50, upload 50-80, final pings 80-100). */
function stepProgress(phase: Phase, progress: number, pingElapsedSec: number): number {
    if (phase === "ping") return Math.min(0.9, pingElapsedSec / STEP_SECONDS.ping);
    if (phase === "download") return progress / 50;
    if (phase === "upload") return (progress - 50) / 30;
    if (phase === "finishing") return (progress - 80) / 20;
    return 0;
}

function secondsLeft(phase: Phase, fraction: number): number {
    const order: (keyof typeof STEP_SECONDS)[] = ["ping", "download", "upload", "finishing"];
    const i = order.indexOf(phase as keyof typeof STEP_SECONDS);
    if (i < 0) return 0;
    const rest = order.slice(i + 1).reduce((sum, key) => sum + STEP_SECONDS[key], 0);
    return Math.max(1, Math.ceil((1 - Math.min(1, fraction)) * STEP_SECONDS[order[i]] + rest));
}

/** What the result means in everyday use. */
function verdict(down: number, up: number): string {
    const main =
        down >= 200
            ? "Plenty for 4K on several screens, big downloads and gaming."
            : down >= 50
            ? "Great for 4K streaming, video calls and gaming."
            : down >= 25
            ? "Good for 4K streaming and video calls."
            : down >= 10
            ? "Fine for HD streaming and video calls."
            : down >= 4
            ? "OK for browsing and SD video; HD may pause to load."
            : "Slow: pages and video will struggle.";
    return down >= 10 && up < 3 ? `${main} Uploads are slow, so your video may look blurry on calls.` : main;
}

export default function SpeedTestPage() {
    const [phase, setPhase] = useState<Phase>("idle");
    const [sample, setSample] = useState<EngineSample | null>(null);
    const [result, setResult] = useState<TestResult | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [provider, setProvider] = useState<string | null>(null);
    const [server, setServer] = useState<string | null>(null);
    const engineRef = useRef<BufferbloatEngine | null>(null);
    const startedAt = useRef(0);
    const [pings, setPings] = useState<number[]>([]);
    const [trace, setTrace] = useState<number[]>([]);
    const [stoppedAt, setStoppedAt] = useState<StepKey | null>(null);
    const [wasStopped, setWasStopped] = useState(false);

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
                const code = (res.headers.get("cf-ray") || "").split("-")[1] || "";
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
        setPings([]);
        setTrace([]);
        setStoppedAt(null);
        setWasStopped(false);
        setPhase("ping");
        startedAt.current = performance.now();

        let lastPhase: Phase = "ping";
        // Reports still on their way after Stop belong to a test that no longer exists
        const isCurrent = () => engineRef.current === engine;
        const engine = new BufferbloatEngine((data) => {
            if (!isCurrent()) return;
            const next = phaseOf(data);
            setSample(data);
            setPhase(next);
            if (next === "download" || next === "upload") {
                // A new step starts a new trace
                setTrace((prev) => [...(next === lastPhase ? prev : []), next === "download" ? data.download : data.upload].slice(-40));
            }
            lastPhase = next;
        }, {
            // The quiet pings after the upload only matter for the bufferbloat grade
            finalPings: false,
            onIdlePing: (ms) => {
                if (!isCurrent()) return;
                setPings((prev) => [...prev, ms].slice(-8));
                setSample((prev) => ({ progress: 0, download: 0, upload: 0, jitter: 0, ...prev, latency: ms }));
            },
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
            setStoppedAt(STEP_OF[lastPhase] ?? "ping");
            setPhase("failed");
            setErrorMessage(err instanceof SpeedTestError ? err.message : "Something went wrong while running the test.");
        }
    };

    const stopTest = () => {
        const engine = engineRef.current;
        engineRef.current = null;
        engine?.abort();
        setStoppedAt(STEP_OF[phase] ?? "ping");
        setWasStopped(true);
        setPhase("idle");
        setSample(null);
    };

    const clearHistory = () => {
        setHistory([]);
        try {
            localStorage.removeItem(HISTORY_KEY);
        } catch {
            // Nothing to clear
        }
    };

    const liveMbps = phase === "download" ? sample?.download ?? 0 : phase === "upload" ? sample?.upload ?? 0 : 0;
    const tone: GaugeTone = phase === "ping" ? "ping" : phase === "download" ? "download" : phase === "upload" ? "upload" : "quiet";
    const gauge =
        phase === "done" && result
            ? { mbps: result.download, value: formatMbps(result.download), unit: "Mbps download", caption: "Completed", tone: "download" as GaugeTone }
            : phase === "ping"
            ? { mbps: 0, value: sample?.latency ? String(Math.round(sample.latency)) : "–", unit: "ms", caption: "Measuring ping", tone }
            : phase === "download" || phase === "upload"
            ? { mbps: liveMbps, value: formatMbps(liveMbps), unit: "Mbps", caption: phase === "download" ? "Download" : "Upload", tone }
            : phase === "finishing"
            ? { mbps: 0, value: "Almost done", unit: "", caption: "Checking ping again", tone }
            : phase === "failed"
            ? { mbps: 0, value: "Not finished", unit: "", caption: "See the message", tone }
            : { mbps: 0, value: wasStopped ? "Stopped" : "Ready", unit: "", caption: wasStopped ? "Ready when you are" : "Press start below", tone };

    const stepFraction = stepProgress(phase, sample?.progress ?? 0, isRunning ? (performance.now() - startedAt.current) / 1000 : 0);
    const status = isRunning
        ? `About ${secondsLeft(phase, stepFraction)} seconds left`
        : phase === "done" && result
        ? verdict(result.download, result.upload)
        : wasStopped
        ? "Test stopped. Nothing was saved."
        : phase === "failed"
        ? "The test did not finish."
        : "Takes about 15 seconds · uses up to 120 MB of data";

    const downloadValue = result ? result.download : phase === "download" || phase === "upload" || phase === "finishing" ? sample?.download ?? 0 : null;
    const uploadValue = result ? result.upload : phase === "upload" || phase === "finishing" ? sample?.upload ?? 0 : null;

    const stats = [
        { label: "Download", unit: "Mbps", icon: Download, value: downloadValue === null ? null : formatMbps(downloadValue), active: phase === "download" },
        { label: "Upload", unit: "Mbps", icon: Upload, value: uploadValue === null ? null : formatMbps(uploadValue), active: phase === "upload" },
        { label: "Ping", unit: "ms", icon: Activity, value: result ? String(result.idlePing) : isRunning && pings.length ? String(Math.round([...pings].sort((x, y) => x - y)[pings.length >> 1])) : null, active: phase === "ping" },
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
                        {/* Gauge, steps and the one button */}
                        <div className="lg:col-span-6 flex flex-col items-center gap-5 w-full max-w-[340px] mx-auto">
                            <div className="w-full max-w-[280px] sm:max-w-[340px] aspect-[300/262]">
                                <SpeedGauge tone={gauge.tone} mbps={gauge.mbps} pings={pings} trace={trace} value={gauge.value} unit={gauge.unit} caption={gauge.caption} />
                            </div>

                            <div className="w-full space-y-3">
                                <StepTracker
                                    current={isRunning ? STEP_OF[phase] ?? null : null}
                                    progress={stepFraction}
                                    complete={phase === "done"}
                                    stoppedAt={phase === "failed" || wasStopped ? stoppedAt : null}
                                />
                                <p className={`text-sm text-center text-pretty ${phase === "done" ? "text-ink font-semibold" : "text-muted"}`} aria-live="polite">
                                    {status}
                                </p>
                            </div>

                            {isRunning ? (
                                <button
                                    type="button"
                                    onClick={stopTest}
                                    className="w-full sm:w-auto min-h-11 inline-flex items-center justify-center gap-2 px-8 py-3 border border-line-strong bg-surface text-ink font-bold text-base rounded-xl hover:bg-well active:scale-[0.98] transition cursor-pointer"
                                >
                                    <Square size={14} fill="currentColor" aria-hidden="true" />
                                    <span>Stop Test</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={startTest}
                                    className="w-full sm:w-auto min-h-11 inline-flex items-center justify-center gap-2 px-10 py-3.5 bg-primary text-foreground font-bold text-base rounded-xl hover:bg-primary-dark active:scale-[0.98] transition cursor-pointer"
                                >
                                    <Play size={18} aria-hidden="true" />
                                    <span>{result || errorMessage || wasStopped ? "Test Again" : "Start Speed Test"}</span>
                                </button>
                            )}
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
