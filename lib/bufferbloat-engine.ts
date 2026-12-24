export interface TestResult {
    download: number; // Mbps
    upload: number; // Mbps
    latency: number; // ms added latency in the worse direction (median loaded minus idle)
    idlePing: number; // ms median unloaded round trip
    downloadBloat: number; // ms median added latency while downloading
    uploadBloat: number; // ms median added latency while uploading
    jitter: number; // ms, across the whole test including under load
    /** Ms. Average change between consecutive pings while the connection was quiet, as speed tests report it. */
    idleJitter: number;
    grade: BufferbloatGrade;
    /**
     * False when a transfer was still speeding up as its phase ended, so the line was
     * probably never full. A good grade from such a run is not trustworthy.
     */
    saturated: boolean;
    downloadStreams: number;
    uploadStreams: number;
}

export type BufferbloatGrade = "A+" | "A" | "B" | "C" | "D" | "F";

/**
 * The scale most bufferbloat tests share (Waveform, PeakHour, BufferSpeed), so a
 * grade here means the same as a grade there. Upper limit of added latency in ms.
 */
export const GRADE_SCALE: { grade: BufferbloatGrade; maxMs: number }[] = [
    { grade: "A+", maxMs: 5 },
    { grade: "A", maxMs: 30 },
    { grade: "B", maxMs: 60 },
    { grade: "C", maxMs: 200 },
    { grade: "D", maxMs: 400 },
    { grade: "F", maxMs: Infinity },
];

export function gradeForDelay(addedMs: number): BufferbloatGrade {
    return GRADE_SCALE.find((band) => addedMs <= band.maxMs)!.grade;
}

export interface EngineSample {
    progress: number;
    download: number;
    latency: number;
    jitter: number;
    upload: number;
}

/**
 * Download data and pings are static files served by the CDN, not by server code. Data made
 * by server code counts against the hosting plan's small origin-transfer allowance (10 GB a
 * month on the free plan), which the test used up within a day; static files count against
 * the much larger CDN allowance and also answer faster, so pings are closer to the real
 * network ping. The query string only stops the browser reusing a copy; the CDN ignores it.
 */
const DOWNLOAD_FILE = "/speedtest/2mb.bin";
const PING_FILE = "/speedtest/ping.txt";

/**
 * Most data one test may move. A phase stops early once it reaches its cap after enough time
 * to grade it, and always stops at twice the cap. Uploads still pass through server code, so
 * their cap is the smaller one.
 */
const DOWNLOAD_CAP_BYTES = 60 * 1024 * 1024;
const UPLOAD_CAP_BYTES = 20 * 1024 * 1024;
const MIN_LOADED_MS = 3000; // Time under load needed for a grade, including the warm-up
const HARD_CAP_MIN_MS = 1000;
const UPLOAD_PAYLOAD_BYTES = 524288; // 512 KB per POST chunk (safe under serverless limits)
const DOWNLOAD_MS = 6000;
const UPLOAD_MS = 5000;
const IDLE_MS = 1200;
const RAMP_UP_MS = 1500; // Probes while streams are still being added are charted but not graded
const IDLE_PROBES = 10;

/**
 * Each stream from the test server is limited on its own, so one stream cannot fill a
 * fast line. Like Cloudflare's and Apple's tests, streams are added while throughput is
 * still rising, until it levels off.
 */
const START_DOWNLOAD_STREAMS = 4;
const MAX_DOWNLOAD_STREAMS = 16;
const START_UPLOAD_STREAMS = 2;
const MAX_UPLOAD_STREAMS = 8;
const STREAM_STEP = 2;
const CHECKPOINT_MS = 500;
const STILL_RISING = 1.1; // 10% more throughput than the last checkpoint means the line is not full yet

/** Average change between consecutive values. */
function meanStep(values: number[]): number {
    if (values.length < 2) return 0;
    let sum = 0;
    for (let i = 1; i < values.length; i++) sum += Math.abs(values[i] - values[i - 1]);
    return sum / (values.length - 1);
}

/**
 * True once a phase has moved its share of data and run long enough to grade, or moved twice
 * its share. The second stop still waits one second and for enough pings, so even a
 * multi-gigabit line can be graded.
 */
function reachedCap(bytes: number, cap: number, elapsedMs: number, probes: number): boolean {
    if (bytes >= cap && elapsedMs >= MIN_LOADED_MS) return true;
    return bytes >= cap * 2 && elapsedMs >= HARD_CAP_MIN_MS && probes >= MIN_PROBES_PER_PHASE + 2;
}

/**
 * On a very fast line the hard cap can end a phase before the warm-up is over. The probes
 * from that short phase are then graded, leaving out the first two, which were sent before
 * the transfers got going.
 */
function fallBackToEarlyProbes(graded: number[], all: number[]): void {
    if (graded.length < MIN_PROBES_PER_PHASE) graded.splice(0, graded.length, ...all.slice(2));
}

/** Adds streams while throughput keeps rising, and records whether it levelled off. */
class StreamScaler {
    private lastBytes = 0;
    private lastMbps = 0;
    private lastCheck: number;
    private readonly risingChecks: boolean[] = [];

    constructor(
        private readonly start: number,
        private readonly counter: { total: number },
        private readonly addStream: () => void,
        private readonly getStreams: () => number,
        private readonly maxStreams: number
    ) {
        this.lastCheck = start;
    }

    tick(now: number): void {
        if (now - this.lastCheck < CHECKPOINT_MS) return;
        const mbps = ((this.counter.total - this.lastBytes) * 8) / ((now - this.lastCheck) / 1000) / 1_000_000;
        const rising = mbps > this.lastMbps * STILL_RISING;
        this.risingChecks.push(rising);
        if (rising && this.getStreams() < this.maxStreams) {
            for (let i = 0; i < STREAM_STEP; i++) this.addStream();
        }
        this.lastBytes = this.counter.total;
        this.lastMbps = mbps;
        this.lastCheck = now;
    }

    /**
     * True once throughput stopped rising at some point after the start. The line counts as
     * not full only if every checkpoint in the last second was still climbing: normal
     * speed wobble must not throw away a good result.
     */
    levelledOff(): boolean {
        const n = this.risingChecks.length;
        if (n < 3) return false;
        return !(this.risingChecks[n - 1] && this.risingChecks[n - 2]);
    }
}
const PROBE_TIMEOUT_MS = 3000; // A probe this slow counts as severe queue delay
const RETRY_DELAY_MS = 250; // Back off after a failed transfer instead of hammering the endpoint
const MIN_PROBES_PER_PHASE = 2;

/** Raised when too little data was measured to give an honest grade. */
export class SpeedTestError extends Error {
    constructor(message = "The speed test could not reach the test server.") {
        super(message);
        this.name = "SpeedTestError";
    }
}

function buildUploadPayload(): Uint8Array {
    const buf = new Uint8Array(UPLOAD_PAYLOAD_BYTES);
    let seed = 0x9e3779b9;
    for (let i = 0; i < buf.length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        buf[i] = (seed >>> 16) & 0xff;
    }
    return buf;
}

function median(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** Typical added delay. The median ignores the odd slow probe, as other bufferbloat tests do. */
function computeDeltaMs(rtts: number[], baseline: number): number {
    if (rtts.length === 0) return 0;
    return Math.max(0, Math.round(median(rtts) - baseline));
}

export class BufferbloatEngine {
    private isRunning = false;
    private abortCtrl: AbortController | null = null;
    private onUpdate: (data: EngineSample) => void;
    private onIdlePing?: (ms: number) => void;

    /**
     * onIdlePing, if given, hears each ping of the first quiet measurement, before progress
     * updates start. onUpdate is not called for those, so charts built from it are unchanged.
     */
    constructor(onUpdate: (data: EngineSample) => void, onIdlePing?: (ms: number) => void) {
        this.onUpdate = onUpdate;
        this.onIdlePing = onIdlePing;
    }

    public abort(): void {
        this.abortCtrl?.abort();
        this.isRunning = false;
    }

    /** Network timings for probe URLs, reported by the browser shortly after each response. */
    private probeTimings = new Map<string, PerformanceResourceTiming>();
    private observer: PerformanceObserver | null = null;

    private watchProbeTimings(): void {
        if (typeof PerformanceObserver === "undefined") return;
        try {
            this.observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.name.includes("mode=ping")) this.probeTimings.set(entry.name, entry as PerformanceResourceTiming);
                }
            });
            this.observer.observe({ type: "resource" });
        } catch {
            this.observer = null;
        }
    }

    private stopWatchingProbeTimings(): void {
        this.observer?.disconnect();
        this.observer = null;
        this.probeTimings.clear();
    }

    /**
     * Times one small request. The browser's own network timing (request sent to first
     * byte back) is used where available: a stopwatch in page code also counts the time
     * the browser spends busy with the test's own transfers, which made results far worse
     * than the connection really was.
     */
    private async measureRtt(signal: AbortSignal): Promise<number | null> {
        const start = performance.now();
        const url = new URL(`${PING_FILE}?t=${start.toFixed(2)}`, location.href).href;
        const probeCtrl = new AbortController();
        let timedOut = false;
        const onAbort = () => probeCtrl.abort();
        if (signal.aborted) return null;
        signal.addEventListener("abort", onAbort);
        const timer = setTimeout(() => {
            timedOut = true;
            probeCtrl.abort();
        }, PROBE_TIMEOUT_MS);
        try {
            // Without cookies the browser opens a separate connection, so probes do not wait behind test data
            const res = await fetch(url, {
                method: "GET",
                cache: "no-store",
                credentials: "omit",
                signal: probeCtrl.signal,
            });
            if (!res.ok) return null;
            await res.text();
            const stopwatch = performance.now() - start;
            const network = await this.networkTime(url);
            const rtt = network ?? stopwatch;
            return Number.isFinite(rtt) && rtt > 0 ? Math.max(1, Math.round(rtt)) : 1;
        } catch {
            return timedOut ? PROBE_TIMEOUT_MS : null;
        } finally {
            clearTimeout(timer);
            signal.removeEventListener("abort", onAbort);
        }
    }

    private async networkTime(url: string): Promise<number | null> {
        if (!this.observer) return null;
        for (let i = 0; i < 10; i++) {
            const entry = this.probeTimings.get(url);
            if (entry) {
                this.probeTimings.delete(url);
                const ms = entry.responseStart - entry.requestStart;
                return entry.requestStart > 0 && ms > 0 ? ms : null;
            }
            await this.delay(10);
        }
        return null;
    }

    /**
     * Runs the full test. Rejects with SpeedTestError when the server cannot be
     * reached, so a failed run is never presented as a perfect grade.
     */
    public async runTest(): Promise<TestResult> {
        if (this.isRunning) throw new Error("Test already running");
        this.isRunning = true;
        this.watchProbeTimings();
        try {
            return await this.measure();
        } finally {
            this.stopWatchingProbeTimings();
            this.isRunning = false;
        }
    }

    private async measure(): Promise<TestResult> {
        this.abortCtrl = new AbortController();
        const masterSignal = this.abortCtrl.signal;

        const allJitters: number[] = [];
        // Graded probes only: those taken after each transfer has finished speeding up
        const dlLoadedRtts: number[] = [];
        const ulLoadedRtts: number[] = [];
        const idleRtts: number[] = [];

        let lastRtt: number | null = null;
        const recordJitter = (rtt: number): number => {
            const diff = lastRtt !== null ? Math.max(0, Math.round(Math.abs(rtt - lastRtt))) : 1;
            lastRtt = rtt;
            allJitters.push(diff);
            return diff;
        };

        // 0. Unloaded baseline, after one warm-up probe that opens the connection
        for (let i = 0; i <= IDLE_PROBES; i++) {
            const rtt = await this.measureRtt(masterSignal);
            if (rtt !== null && i > 0) {
                idleRtts.push(rtt);
                recordJitter(rtt);
                if (rtt < PROBE_TIMEOUT_MS) this.onIdlePing?.(rtt);
            }
            await this.delay(60);
        }
        if (idleRtts.filter((rtt) => rtt < PROBE_TIMEOUT_MS).length < MIN_PROBES_PER_PHASE) {
            throw new SpeedTestError();
        }
        const initialBaseline = Math.round(median(idleRtts));
        let currentLatency = initialBaseline;
        let currentJitter = 1;
        let latestDownloadMbps = 0;
        let latestUploadMbps = 0;

        const emit = (progress: number) => {
            this.onUpdate({
                progress: Math.min(100, Math.max(0, Math.round(progress))),
                download: Math.max(0, Number(latestDownloadMbps.toFixed(1))),
                upload: Math.max(0, Number(latestUploadMbps.toFixed(1))),
                latency: Math.max(1, Math.round(currentLatency)),
                jitter: Math.max(0, Math.round(currentJitter)),
            });
        };

        emit(0);

        // 1. PHASE 1: DOWNLOAD LOAD (0 -> 50%)
        const dlCtrl = new AbortController();
        const dlBytesCounter = { total: 0, recent: 0 };
        const dlWorker = async (workerId: number) => {
            let seq = 0;
            while (!dlCtrl.signal.aborted && !masterSignal.aborted) {
                try {
                    const res = await fetch(
                        `${DOWNLOAD_FILE}?w=${workerId}&s=${seq++}&r=${Math.random().toString(36).slice(2)}`,
                        { cache: "no-store", signal: dlCtrl.signal }
                    );
                    const reader = res.ok ? res.body?.getReader() : undefined;
                    if (!reader) {
                        await this.delay(RETRY_DELAY_MS);
                        continue;
                    }
                    while (!dlCtrl.signal.aborted) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        const bytes = value?.byteLength ?? 0;
                        dlBytesCounter.total += bytes;
                        dlBytesCounter.recent += bytes;
                    }
                } catch {
                    if (dlCtrl.signal.aborted) break;
                    await this.delay(RETRY_DELAY_MS);
                }
            }
        };

        const dlWorkers: Promise<void>[] = [];
        const addDlStream = () => dlWorkers.push(dlWorker(dlWorkers.length));
        for (let i = 0; i < START_DOWNLOAD_STREAMS; i++) addDlStream();
        const dlStart = performance.now();
        const dlScaler = new StreamScaler(dlStart, dlBytesCounter, addDlStream, () => dlWorkers.length, MAX_DOWNLOAD_STREAMS);
        let lastTick = dlStart;
        const dlSamplesMbps: number[] = [];
        const dlAllRtts: number[] = [];
        let dlCapped = false;

        while (!masterSignal.aborted) {
            await this.delay(110);
            const now = performance.now();
            const elapsed = now - dlStart;
            const winSec = Math.max(0.05, (now - lastTick) / 1000);
            const windowMbps = (dlBytesCounter.recent * 8) / (winSec * 1_000_000);
            dlBytesCounter.recent = 0;
            lastTick = now;

            if (windowMbps > 0) {
                latestDownloadMbps = latestDownloadMbps > 0 ? latestDownloadMbps * 0.4 + windowMbps * 0.6 : windowMbps;
                dlSamplesMbps.push(latestDownloadMbps);
            }

            dlScaler.tick(now);

            const probe = await this.measureRtt(dlCtrl.signal);
            if (probe !== null) {
                currentLatency = probe;
                currentJitter = recordJitter(probe);
                dlAllRtts.push(probe);
                if (performance.now() - dlStart >= RAMP_UP_MS) dlLoadedRtts.push(probe);
            }

            const pct = Math.min(49, (elapsed / DOWNLOAD_MS) * 50);
            emit(pct);
            if (elapsed >= DOWNLOAD_MS) break;
            if (reachedCap(dlBytesCounter.total, DOWNLOAD_CAP_BYTES, elapsed, dlAllRtts.length)) {
                dlCapped = true;
                break;
            }
        }
        dlCtrl.abort();
        await Promise.allSettled(dlWorkers);

        const dlElapsedSec = Math.max(0.2, (performance.now() - dlStart) / 1000);
        const avgDownloadMbps =
            dlBytesCounter.total > 0
                ? (dlBytesCounter.total * 8) / (dlElapsedSec * 1_000_000)
                : dlSamplesMbps.length > 0
                ? median(dlSamplesMbps)
                : latestDownloadMbps;
        latestDownloadMbps = Number(avgDownloadMbps.toFixed(1));
        fallBackToEarlyProbes(dlLoadedRtts, dlAllRtts);
        if (dlBytesCounter.total === 0 || dlLoadedRtts.length < MIN_PROBES_PER_PHASE) {
            throw new SpeedTestError("The connection dropped during the download test.");
        }
        emit(50);

        // 2. PHASE 2: UPLOAD LOAD (50 -> 80%)
        const ulCtrl = new AbortController();
        const ulPayload = buildUploadPayload();
        const ulBytesCounter = { total: 0, recent: 0 };

        const ulWorker = async (workerId: number) => {
            let seq = 0;
            while (!ulCtrl.signal.aborted && !masterSignal.aborted) {
                try {
                    const res = await fetch(`/api/speedtest?mode=up&w=${workerId}&s=${seq++}`, {
                        method: "POST",
                        body: ulPayload as unknown as BodyInit,
                        cache: "no-store",
                        signal: ulCtrl.signal,
                    });
                    if (res.ok) {
                        ulBytesCounter.total += ulPayload.byteLength;
                        ulBytesCounter.recent += ulPayload.byteLength;
                    } else {
                        await this.delay(RETRY_DELAY_MS);
                    }
                } catch {
                    if (ulCtrl.signal.aborted) break;
                    await this.delay(RETRY_DELAY_MS);
                }
            }
        };

        const ulWorkers: Promise<void>[] = [];
        const addUlStream = () => ulWorkers.push(ulWorker(ulWorkers.length));
        for (let i = 0; i < START_UPLOAD_STREAMS; i++) addUlStream();
        const ulStart = performance.now();
        const ulScaler = new StreamScaler(ulStart, ulBytesCounter, addUlStream, () => ulWorkers.length, MAX_UPLOAD_STREAMS);
        lastTick = ulStart;
        const ulSamplesMbps: number[] = [];
        const ulAllRtts: number[] = [];
        let ulCapped = false;

        while (!masterSignal.aborted) {
            await this.delay(110);
            const now = performance.now();
            const elapsed = now - ulStart;
            const winSec = Math.max(0.05, (now - lastTick) / 1000);
            const windowMbps = (ulBytesCounter.recent * 8) / (winSec * 1_000_000);
            ulBytesCounter.recent = 0;
            lastTick = now;

            if (windowMbps > 0) {
                latestUploadMbps = latestUploadMbps > 0 ? latestUploadMbps * 0.4 + windowMbps * 0.6 : windowMbps;
                ulSamplesMbps.push(latestUploadMbps);
            }

            ulScaler.tick(now);

            const probe = await this.measureRtt(ulCtrl.signal);
            if (probe !== null) {
                currentLatency = probe;
                currentJitter = recordJitter(probe);
                ulAllRtts.push(probe);
                if (performance.now() - ulStart >= RAMP_UP_MS) ulLoadedRtts.push(probe);
            }

            const pct = 50 + Math.min(29, (elapsed / UPLOAD_MS) * 30);
            emit(pct);
            if (elapsed >= UPLOAD_MS) break;
            if (reachedCap(ulBytesCounter.total, UPLOAD_CAP_BYTES, elapsed, ulAllRtts.length)) {
                ulCapped = true;
                break;
            }
        }
        ulCtrl.abort();
        await Promise.allSettled(ulWorkers);

        const ulElapsedSec = Math.max(0.2, (performance.now() - ulStart) / 1000);
        const avgUploadMbps =
            ulBytesCounter.total > 0
                ? (ulBytesCounter.total * 8) / (ulElapsedSec * 1_000_000)
                : ulSamplesMbps.length > 0
                ? median(ulSamplesMbps)
                : latestUploadMbps;
        latestUploadMbps = Number(avgUploadMbps.toFixed(1));
        fallBackToEarlyProbes(ulLoadedRtts, ulAllRtts);
        if (ulBytesCounter.total === 0 || ulLoadedRtts.length < MIN_PROBES_PER_PHASE) {
            throw new SpeedTestError("The connection dropped during the upload test.");
        }
        emit(80);

        // 3. PHASE 3: IDLE STABILIZATION (80 -> 100%)
        const postIdleRtts: number[] = [];
        const idleStart = performance.now();
        while (!masterSignal.aborted) {
            await this.delay(130);
            const probe = await this.measureRtt(masterSignal);
            if (probe !== null) {
                currentLatency = probe;
                currentJitter = recordJitter(probe);
                postIdleRtts.push(probe);
            }
            const elapsed = performance.now() - idleStart;
            const pct = 80 + Math.min(19, (elapsed / IDLE_MS) * 20);
            emit(pct);
            if (elapsed >= IDLE_MS) break;
        }

        emit(100);

        // Idle probes from before and after the load, so one slow warm-up does not shift the baseline
        const avgBase = median([...idleRtts, ...postIdleRtts]) || initialBaseline;
        const idlePing = Math.max(1, Math.round(avgBase));
        const downloadBloat = computeDeltaMs(dlLoadedRtts, avgBase);
        const uploadBloat = computeDeltaMs(ulLoadedRtts, avgBase);
        // Graded on the worse direction, as other bufferbloat tests do
        const bloatIncrease = Math.max(downloadBloat, uploadBloat);
        const avgJitter =
            allJitters.length > 0
                ? Math.max(1, Math.round(allJitters.reduce((a, b) => a + b, 0) / allJitters.length))
                : 1;

        return {
            download: Math.round(latestDownloadMbps),
            upload: Math.round(latestUploadMbps),
            latency: bloatIncrease,
            idlePing,
            downloadBloat,
            uploadBloat,
            jitter: avgJitter,
            idleJitter: Math.max(0, Math.round((meanStep(idleRtts) + meanStep(postIdleRtts)) / 2)),
            grade: gradeForDelay(bloatIncrease),
            // A phase stopped by its data cap moved data faster than the cap allows, so its line was busy
            saturated: (dlCapped || dlScaler.levelledOff()) && (ulCapped || ulScaler.levelledOff()),
            downloadStreams: dlWorkers.length,
            uploadStreams: ulWorkers.length,
        };
    }

    private delay(ms: number) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}
