"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play, RotateCw, Activity, Waves, Upload, ChevronRight, ArrowRight, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { BufferbloatEngine, GRADE_SCALE, SpeedTestError, TestResult } from "@/lib/bufferbloat-engine";
import { ResultsCharts } from "@/components/bufferbloat/ResultsCharts";
import DiagnosticFaqSection from "@/components/ui/DiagnosticFaqSection";
import { BUFFERBLOAT_FAQS, BUFFERBLOAT_HOWTO_STEPS } from "@/lib/bufferbloat-content";

export interface RunMetrics {
    progress: number;
    download: number;
    latency: number;
    jitter: number;
    upload: number;
}

function getPhaseLabel(progress: number): string {
    if (progress < 50) return "Testing download congestion…";
    if (progress < 80) return "Testing upload congestion…";
    return "Comparing loaded vs idle ping…";
}

function gradeBadgeClasses(grade: string | undefined): string {
    if (grade === "A+" || grade === "A" || grade === "B") return "bg-secondary-strong text-white border-secondary-strong";
    if (grade === "C" || grade === "D") return "bg-primary text-foreground border-primary";
    if (grade === "F") return "bg-red-600 text-white border-red-600";
    return "bg-well text-muted border-line";
}

function gradeLabel(grade: string | undefined): string {
    if (grade === "A+") return "No Bufferbloat (Excellent)";
    if (grade === "A") return "Very Little Bufferbloat (Good)";
    if (grade === "B") return "Some Bufferbloat (Fair)";
    if (grade === "C") return "Noticeable Bufferbloat (Poor)";
    if (grade === "D") return "Bad Bufferbloat (Very Poor)";
    if (grade === "F") return "Severe Bufferbloat (Critical)";
    return "Ready to Measure";
}

const GRADE_DESCRIPTIONS: Record<string, { label: string; desc: string }> = {
    "A+": { label: "Excellent", desc: "No bufferbloat. Calls, games and browsing feel the same when the line is busy." },
    A: { label: "Good", desc: "Very little added delay. You are unlikely to notice it." },
    B: { label: "Fair", desc: "Fast-paced games may wobble while someone downloads or uploads." },
    C: { label: "Poor", desc: "Calls lag and games stutter while the line is busy." },
    D: { label: "Very poor", desc: "Calls freeze and pages hang during any big transfer." },
    F: { label: "Critical", desc: "The connection is close to unusable for anything live while it is busy." },
};

// The same bands other bufferbloat tests use, so grades can be compared directly
const GRADE_LEGEND = GRADE_SCALE.map((band, i) => {
    const from = i === 0 ? 0 : GRADE_SCALE[i - 1].maxMs + 1;
    const range = Number.isFinite(band.maxMs) ? `+${from}–${band.maxMs} ms` : `over +${from - 1} ms`;
    return { grade: band.grade, label: `${GRADE_DESCRIPTIONS[band.grade].label} (${range})`, desc: GRADE_DESCRIPTIONS[band.grade].desc };
});

function bloatDeltaColor(ms: number): string {
    if (ms <= 30) return "text-secondary-ink";
    if (ms <= 200) return "text-primary-ink";
    return "text-red-500";
}

export default function BufferbloatPage() {
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<TestResult | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [runMetrics, setRunMetrics] = useState<RunMetrics | null>(null);
    const [metricsHistory, setMetricsHistory] = useState<RunMetrics[]>([]);
    const engineRef = useRef<BufferbloatEngine | null>(null);

    useEffect(() => {
        return () => {
            engineRef.current?.abort();
            engineRef.current = null;
        };
    }, []);

    const startTest = async () => {
        engineRef.current?.abort();
        setIsRunning(true);
        setProgress(0);
        setRunMetrics(null);
        setMetricsHistory([]);
        setResult(null);
        setErrorMessage(null);

        const engine = new BufferbloatEngine((data) => {
            setProgress(data.progress);
            setRunMetrics(data);
            setMetricsHistory((prev) => [...prev, data]);
        });
        engineRef.current = engine;
        try {
            const data = await engine.runTest();
            if (engineRef.current === engine) setResult(data);
        } catch (err) {
            if (engineRef.current !== engine) return;
            setProgress(0);
            setRunMetrics(null);
            setMetricsHistory([]);
            setErrorMessage(
                err instanceof SpeedTestError ? err.message : "Something went wrong while running the test."
            );
        } finally {
            if (engineRef.current === engine) setIsRunning(false);
        }
    };

    const circumference = 816;
    const offset = circumference - (progress / 100) * circumference;

    const gaugeStatus = isRunning
        ? !runMetrics
            ? "Calibrating"
            : runMetrics.progress < 50
            ? "Download"
            : runMetrics.progress < 80
            ? "Upload"
            : "Finishing"
        : result
        ? "Completed"
        : errorMessage
        ? "Failed"
        : "Standby";

    const hasData = metricsHistory.length > 0;

    // No delay can build up on a line that never filled, so a good grade from such a run means nothing.
    // A bad grade still stands: the delay was seen even without a full line.
    const unreliable = result !== null && !result.saturated && ["A+", "A", "B"].includes(result.grade);
    const shownGrade = unreliable ? undefined : result?.grade;

    // Plain-English real-app suitability translation
    const appImpacts = result && !unreliable
        ? [
              {
                  app: "Video Calls (Zoom / Teams)",
                  ok: result.latency <= 30,
                  status: result.latency <= 30 ? "Clear & steady" : result.latency <= 60 ? "Occasional pauses" : "Likely freezes",
              },
              {
                  app: "Gaming (Valorant / LoL / CS2)",
                  ok: result.latency <= 15,
                  status: result.latency <= 15 ? "Low ping spikes" : result.latency <= 35 ? "Mild jitter" : "Desync & lag risk",
              },
              {
                  app: "Voice Chat (Discord)",
                  ok: result.latency <= 40,
                  status: result.latency <= 40 ? "Crisp voice" : "Robotic audio risk",
              },
          ]
        : unreliable
        ? [
              { app: "Video Calls (Zoom / Teams)", ok: null, status: "Run the test again" },
              { app: "Gaming (Valorant / LoL / CS2)", ok: null, status: "Run the test again" },
              { app: "Voice Chat (Discord)", ok: null, status: "Run the test again" },
          ]
        : [
              { app: "Video Calls (Zoom / Teams)", ok: null, status: "Run test to verify" },
              { app: "Gaming (Valorant / LoL / CS2)", ok: null, status: "Run test to verify" },
              { app: "Voice Chat (Discord)", ok: null, status: "Run test to verify" },
          ];

    return (
        <div className="bg-canvas text-ink pb-20">
            <div className="max-w-site mx-auto px-5 sm:px-6 pt-8 pb-10 space-y-12">
                {/* Breadcrumb */}
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-muted">
                    <Link href="/" className="hover:text-ink transition-colors">Overview</Link>
                    <ChevronRight size={14} aria-hidden="true" />
                    <span className="text-ink font-semibold" aria-current="page">Bufferbloat Test</span>
                </nav>

                {/* Header */}
                <div className="max-w-3xl space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary-ink">
                        Loaded Latency, Ping Spike &amp; Router Queue Check
                    </p>
                    <h1 className="text-fluid-hero font-extrabold text-ink tracking-tight leading-tight">
                        Bufferbloat Test
                    </h1>
                    <p className="text-fluid-lead text-muted leading-relaxed">
                        Measure unloaded vs loaded ping and jitter in one click. Diagnose why Valorant, League of Legends, CS2, or Discord stutter during downloads—and get an A+ to F router grade to fix queue delay.
                    </p>
                </div>

                {/* Primary Interactive Workbench */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {/* Left: Precision SVG Arc Gauge */}
                    <div className="lg:col-span-7 bg-surface border border-line rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-between gap-6">
                        <div className="w-full flex items-center justify-between text-xs border-b border-line pb-3">
                            <span className="font-bold text-ink">Live Connection Meter</span>
                            <span className="font-mono text-muted uppercase">{gaugeStatus}</span>
                        </div>

                        <div className="relative w-full max-w-[260px] aspect-square flex items-center justify-center">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 288 288" aria-hidden="true">
                                <circle
                                    className="text-well"
                                    cx="144"
                                    cy="144"
                                    fill="transparent"
                                    r="130"
                                    stroke="currentColor"
                                    strokeWidth="12"
                                />
                                <circle
                                    className="text-primary transition-all duration-300 ease-out"
                                    cx="144"
                                    cy="144"
                                    fill="transparent"
                                    r="130"
                                    stroke="currentColor"
                                    strokeDasharray={circumference}
                                    strokeDashoffset={offset}
                                    strokeLinecap="round"
                                    strokeWidth="12"
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                <span className="text-xs font-semibold text-muted mb-1">
                                    {isRunning ? `${progress}%` : result ? "Download Speed" : "Ready"}
                                </span>
                                <div className="text-4xl sm:text-5xl font-mono font-extrabold text-ink tabular-nums">
                                    {result
                                        ? result.download
                                        : runMetrics
                                        ? runMetrics.download.toFixed(1)
                                        : "--"}
                                </div>
                                <span className="text-xs font-mono uppercase text-muted mt-1">Mbps</span>
                            </div>
                        </div>

                        {/* 3-Column Metrics Strip */}
                        <div className="grid grid-cols-3 gap-4 w-full border-t border-b border-line py-4 text-center">
                            <div>
                                <div className="inline-flex items-center gap-1 text-2xs font-semibold text-muted mb-1">
                                    <Activity size={12} className="text-secondary-ink" aria-hidden="true" />
                                    <span>{result ? "Added Delay" : "Ping"}</span>
                                </div>
                                <div className="text-lg sm:text-xl font-mono font-bold text-ink tabular-nums">
                                    {result ? `+${result.latency} ms` : runMetrics ? `${runMetrics.latency} ms` : "--"}
                                </div>
                            </div>
                            <div className="border-x border-line px-2">
                                <div className="inline-flex items-center gap-1 text-2xs font-semibold text-muted mb-1">
                                    <Waves size={12} className="text-primary-ink" aria-hidden="true" />
                                    <span>Jitter</span>
                                </div>
                                <div className="text-lg sm:text-xl font-mono font-bold text-ink tabular-nums">
                                    {result ? `${result.jitter} ms` : runMetrics ? `${runMetrics.jitter} ms` : "--"}
                                </div>
                            </div>
                            <div>
                                <div className="inline-flex items-center gap-1 text-2xs font-semibold text-muted mb-1">
                                    <Upload size={12} className="text-secondary-ink" aria-hidden="true" />
                                    <span>Upload</span>
                                </div>
                                <div className="text-lg sm:text-xl font-mono font-bold text-ink tabular-nums">
                                    {result ? `${result.upload} Mbps` : runMetrics ? `${runMetrics.upload.toFixed(1)} Mbps` : "--"}
                                </div>
                            </div>
                        </div>

                        {isRunning && runMetrics && (
                            <p role="status" aria-live="polite" className="text-xs font-medium text-muted">
                                {getPhaseLabel(runMetrics.progress)}
                            </p>
                        )}

                        {errorMessage && (
                            <div
                                role="alert"
                                className="w-full flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-ink leading-relaxed"
                            >
                                <AlertTriangle size={16} className="text-red-700 dark:text-red-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
                                <p>
                                    <strong className="font-bold">Test not completed.</strong> {errorMessage} No grade was given. Check your connection, then try again.
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={startTest}
                            disabled={isRunning}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 bg-primary text-foreground font-bold text-sm rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            {isRunning ? <RotateCw size={16} className="animate-spin" aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                            <span>{isRunning ? "Testing Connection…" : result ? "Run Test Again" : errorMessage ? "Try Again" : "Start Bufferbloat Test"}</span>
                        </button>
                    </div>

                    {/* Right: Grade + Everyday App Impact Panel */}
                    <div className="lg:col-span-5 bg-surface border border-line rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-line pb-3">
                                <span className="text-xs font-bold text-ink">Quality Grade</span>
                                <span className="text-xs font-mono text-muted">Idle vs Load Delta</span>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className={`size-16 rounded-2xl border flex items-center justify-center text-3xl font-mono font-extrabold flex-shrink-0 ${gradeBadgeClasses(shownGrade)}`}>
                                    {shownGrade || "?"}
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-ink">{unreliable ? "Result Not Reliable" : gradeLabel(shownGrade)}</h2>
                                    <p className="text-xs text-muted mt-0.5 leading-relaxed">
                                        {result && unreliable
                                            ? `Your connection never filled up (download reached ${result.download} Mbps, upload ${result.upload} Mbps), so no delay could build up and a good grade can't be trusted. Pause other downloads and run the test again.`
                                            : result
                                            ? result.uploadBloat > result.downloadBloat + 15 && result.uploadBloat > 30
                                                ? `Ping typically rose ${result.uploadBloat} ms while uploading, the worse direction.`
                                                : result.downloadBloat > result.uploadBloat + 15 && result.downloadBloat > 30
                                                ? `Ping typically rose ${result.downloadBloat} ms while downloading, the worse direction.`
                                                : `Ping typically rose ${result.latency} ms under load, from a ${result.idlePing} ms idle baseline.`
                                            : "Press Start Bufferbloat Test to check whether your router keeps video calls and gaming responsive."}
                                    </p>
                                </div>
                            </div>

                            {result && !unreliable && ["A+", "A", "B"].includes(result.grade) && (
                                <p className="text-xs text-muted leading-relaxed border-l-2 border-line-strong pl-3">
                                    Measured at {result.download} Mbps down and {result.upload} Mbps up. If your plan is much faster, the test could not fill your line, so the grade may look better than it is. Run it again to confirm.
                                </p>
                            )}

                            {/* Idle Ping vs Download Bloat vs Upload Bloat Breakdown */}
                            <div className="grid grid-cols-3 divide-x divide-line border border-line rounded-xl bg-well/40 text-center py-2.5">
                                <div className="px-1.5 sm:px-2 flex flex-col justify-between">
                                    <div className="text-[10px] sm:text-[11px] font-medium text-muted leading-tight">Idle Ping</div>
                                    <div className="text-sm font-mono font-bold text-ink tabular-nums mt-1">
                                        {result ? `${result.idlePing} ms` : "--"}
                                    </div>
                                </div>
                                <div className="px-1.5 sm:px-2 flex flex-col justify-between">
                                    <div className="text-[10px] sm:text-[11px] font-medium text-muted leading-tight">Download Bloat</div>
                                    <div className={`text-sm font-mono font-bold tabular-nums mt-1 ${result ? bloatDeltaColor(result.downloadBloat) : "text-ink"}`}>
                                        {result ? `+${result.downloadBloat} ms` : "--"}
                                    </div>
                                </div>
                                <div className="px-1.5 sm:px-2 flex flex-col justify-between">
                                    <div className="text-[10px] sm:text-[11px] font-medium text-muted leading-tight">Upload Bloat</div>
                                    <div className={`text-sm font-mono font-bold tabular-nums mt-1 ${result ? bloatDeltaColor(result.uploadBloat) : "text-ink"}`}>
                                        {result ? `+${result.uploadBloat} ms` : "--"}
                                    </div>
                                </div>
                            </div>

                            {result && (
                                <div className="space-y-1.5 pt-2">
                                    <div className="flex justify-between text-xs font-mono">
                                        <span className="text-muted">Queue Delay</span>
                                        <span className="font-bold text-ink">+{result.latency} ms</span>
                                    </div>
                                    <div
                                        role="progressbar"
                                        aria-valuenow={result.latency}
                                        aria-valuemin={0}
                                        aria-valuemax={400}
                                        aria-label="Bufferbloat latency increase"
                                        className="h-2 w-full bg-well rounded-full overflow-hidden"
                                    >
                                        <div
                                            className={`h-full transition-all duration-500 ${
                                                result.latency <= 30 ? "bg-secondary" : result.latency <= 200 ? "bg-primary" : "bg-red-600"
                                            }`}
                                            style={{ width: `${Math.min((result.latency / 400) * 100, 100)}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Plain-English App Suitability Matrix */}
                        <div className="space-y-2.5 border-t border-line pt-4">
                            <span className="text-xs font-bold text-ink block">Everyday App Verdict</span>
                            <div className="divide-y divide-line border border-line rounded-xl bg-well/40">
                                {appImpacts.map((item) => (
                                    <div key={item.app} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                                        <span className="font-medium text-ink">{item.app}</span>
                                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                                            {item.ok === true && <CheckCircle2 size={14} className="text-secondary-ink" aria-hidden="true" />}
                                            {item.ok === false && (result && result.latency > 200 ? <XCircle size={14} className="text-red-500" aria-hidden="true" /> : <AlertTriangle size={14} className="text-primary-ink" aria-hidden="true" />)}
                                            <span className={item.ok === null ? "text-muted font-normal" : ""}>{item.status}</span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Live Charts */}
                {hasData && (
                    <section aria-label="Real-time test charts" className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                            <div>
                                <h2 className="text-fluid-h2 font-bold text-ink">Live Bandwidth &amp; Latency Graph</h2>
                                <p className="text-xs text-muted mt-0.5">
                                    Synchronized download, upload, and loaded ping telemetry across test phases — hover or drag across either chart to inspect samples.
                                </p>
                            </div>
                            <span className={`text-xs font-mono font-semibold flex-shrink-0 ${result ? "text-secondary-ink" : "text-primary-ink"}`}>
                                {result ? "Diagnostic Complete" : "Live Streaming…"}
                            </span>
                        </div>
                        <ResultsCharts data={metricsHistory} result={result} />
                    </section>
                )}

                {/* Grade Scale & Router Fixes Ledger */}
                <section aria-label="Grading scale and router fixes" className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6 border-t border-line">
                    <div className="space-y-4">
                        <h2 className="text-fluid-h2 font-bold text-ink">Understanding Your Grade (A+ to F)</h2>
                        <div className="bg-surface border border-line rounded-2xl divide-y divide-line overflow-hidden">
                            {GRADE_LEGEND.map((item) => (
                                <div
                                    key={item.grade}
                                    className={`px-4 py-3.5 flex items-start gap-3.5 ${
                                        shownGrade === item.grade ? "bg-well/70" : ""
                                    }`}
                                >
                                    <span className={`size-8 rounded-lg border text-sm font-mono font-bold flex items-center justify-center flex-shrink-0 ${gradeBadgeClasses(item.grade)}`}>
                                        {item.grade}
                                    </span>
                                    <div>
                                        <div className="text-sm font-bold text-ink">{item.label}</div>
                                        <p className="text-xs text-muted mt-0.5 leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h2 className="text-fluid-h2 font-bold text-ink">How to Fix High Bufferbloat</h2>
                        <div className="bg-surface border border-line rounded-2xl divide-y divide-line overflow-hidden">
                            {[
                                {
                                    title: "1. Enable Smart Queue Management (SQM: CAKE or FQ-CoDel)",
                                    desc: "In router settings (OpenWrt, UniFi, pfSense, OPNsense, or AsusWRT-Merlin), turn on SQM with CAKE or FQ-CoDel so tiny game and voice packets bypass heavy downloads.",
                                },
                                {
                                    title: "2. Cap QoS Bandwidth at 90–95% of Line Speed",
                                    desc: "If your ISP router lacks SQM, enable QoS and set upload/download limits slightly below your plan maximum so queues pace traffic before packets hit your modem.",
                                },
                                {
                                    title: "3. Switch From Wi-Fi to Cat6 Ethernet for Gaming",
                                    desc: "Eliminates wireless half-duplex airtime contention and retries that cause sudden ping spikes, packet delay, and hit-registration desync in Valorant or League of Legends.",
                                },
                            ].map((tip) => (
                                <div key={tip.title} className="p-4 sm:p-5 space-y-1">
                                    <h3 className="text-sm font-bold text-ink">{tip.title}</h3>
                                    <p className="text-xs text-muted leading-relaxed">{tip.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 4-Step Methodology (Synced with HowTo Structured Data) */}
                <section aria-labelledby="bufferbloat-steps-heading" className="space-y-4">
                    <h2 id="bufferbloat-steps-heading" className="text-fluid-h2 font-bold text-ink">
                        How to Run the Bufferbloat Test (4 Steps)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {BUFFERBLOAT_HOWTO_STEPS.map((step) => (
                            <div key={step.position} className="bg-surface border border-line rounded-2xl p-5 space-y-2">
                                <span className="inline-flex items-center justify-center size-7 rounded-lg bg-well border border-line text-xs font-mono font-bold text-secondary-ink">
                                    {step.position}
                                </span>
                                <h3 className="text-sm font-bold text-ink">{step.name}</h3>
                                <p className="text-xs text-muted leading-relaxed">{step.text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Gaming Lag & Loaded Latency Explainer */}
                <section className="bg-surface border border-line rounded-2xl p-6 sm:p-8 space-y-4">
                    <h2 className="text-fluid-h2 font-bold text-ink">Why Fast Connections Still Lag &amp; Desync in Games</h2>
                    <p className="text-sm text-muted leading-relaxed max-w-3xl">
                        Paying for 500 Mbps or 1 Gbps gives you a wide highway, but normal speed tests only measure how wide the road is when empty. If someone streams video, uploads cloud backups, or downloads a patch, unmanaged router queues trap rapid UDP game inputs (such as Valorant, League of Legends, or CS2 packets) behind bulky transfers—turning a 20 ms idle ping into 180+ ms lag spikes and hit-registration desync.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-line text-xs">
                        <div>
                            <div className="font-bold text-ink mb-1">Idle Unloaded Ping (ms)</div>
                            <p className="text-muted">Your baseline reaction speed when the network has zero congestion.</p>
                        </div>
                        <div>
                            <div className="font-bold text-primary-ink mb-1">Loaded Ping Delta (+ms)</div>
                            <p className="text-muted">How much latency climbs under download and upload saturation—the true measure of bloat.</p>
                        </div>
                        <div>
                            <div className="font-bold text-ink mb-1">Packet Jitter (ms)</div>
                            <p className="text-muted">Inconsistent delay between packets that triggers rubberbanding, desync, and robotic voice audio.</p>
                        </div>
                    </div>
                </section>

                <DiagnosticFaqSection title="Bufferbloat Questions & Answers" items={BUFFERBLOAT_FAQS} />

                {/* Bottom Deep Teal Navigation Callout */}
                <section className="bg-brand text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                        <h2 className="text-xl font-bold text-white">Need browser, IP, or display info too?</h2>
                        <p className="text-xs text-white/80 leading-relaxed">
                            Inspect your entire device profile or run our WebRTC VPN leak audit on the main overview dashboard.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-foreground font-bold text-xs rounded-xl hover:bg-primary-dark transition-colors"
                        >
                            <span>Full Device Check</span>
                            <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                        <Link
                            href="/what-is-my-ip"
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 text-white border border-white/20 font-semibold text-xs rounded-xl hover:bg-white/15 transition-colors"
                        >
                            <span>Check IP &amp; Leaks</span>
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
}
