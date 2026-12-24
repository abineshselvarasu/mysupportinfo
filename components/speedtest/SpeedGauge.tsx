/**
 * Speed gauge: an arc that fills with the live speed, a marker at its tip, and the logo's
 * heartbeat line in the middle. The heartbeat beats once per ping while ping is measured and
 * becomes a trace of the speed during download and upload.
 *
 * Every coordinate is rounded to 2 decimals: the server and the browser can differ in the last
 * digit of Math.cos/Math.sin, which made the page fail hydration.
 */

export type GaugeTone = "ping" | "download" | "upload" | "quiet";

const SCALE = [0, 1, 5, 10, 20, 30, 50, 75, 100, 250, 500, 1000];
const LABELLED = new Set([0, 10, 100, 500, 1000]);
const ARC_START = 135; // degrees, clockwise from the right-hand side
const ARC_SWEEP = 270;
const CX = 150;
const CY = 150;
const R = 118;

// The heartbeat sits in this box, between the scale labels and the number
const BEAT_LEFT = 100;
const BEAT_RIGHT = 200;
const BEAT_BASE = 114;

const round = (n: number) => Math.round(n * 100) / 100;

function pointAt(angleDeg: number, radius: number): { x: number; y: number } {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: round(CX + radius * Math.cos(rad)), y: round(CY + radius * Math.sin(rad)) };
}

/** Marks are evenly spaced, so slow and fast connections both move the gauge visibly. */
export function scaleFraction(mbps: number): number {
    if (!(mbps > 0)) return 0;
    const top = SCALE[SCALE.length - 1];
    if (mbps >= top) return 1;
    const i = SCALE.findIndex((mark) => mark > mbps) - 1;
    return (i + (mbps - SCALE[i]) / (SCALE[i + 1] - SCALE[i])) / (SCALE.length - 1);
}

function arcPath(fraction: number): string {
    const sweep = Math.max(0.001, fraction) * ARC_SWEEP;
    const start = pointAt(ARC_START, R);
    const end = pointAt(ARC_START + sweep, R);
    return `M ${start.x} ${start.y} A ${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${end.x} ${end.y}`;
}

/** The logo's resting heartbeat. */
const RESTING_BEAT = `M ${BEAT_LEFT} ${BEAT_BASE} H 136 L 142 104 L 149 124 L 156 106 L 161 ${BEAT_BASE} H ${BEAT_RIGHT}`;

/** One beat per ping; a slower ping draws a taller beat. */
function pingBeats(pings: number[]): string {
    if (pings.length === 0) return RESTING_BEAT;
    const slots = 8;
    const width = (BEAT_RIGHT - BEAT_LEFT) / slots;
    const shown = pings.slice(-slots);
    const fastest = Math.min(...shown);
    let d = `M ${BEAT_LEFT} ${BEAT_BASE}`;
    shown.forEach((ms, i) => {
        const x = BEAT_LEFT + i * width;
        const h = round(Math.min(16, 7 + ((ms - fastest) / Math.max(fastest, 1)) * 9));
        d += ` L ${round(x + width * 0.3)} ${BEAT_BASE} L ${round(x + width * 0.45)} ${round(BEAT_BASE - h)} L ${round(x + width * 0.6)} ${round(BEAT_BASE + h * 0.5)} L ${round(x + width * 0.72)} ${BEAT_BASE}`;
    });
    return `${d} H ${BEAT_RIGHT}`;
}

/** The recent speed as a trace that rises with it. */
function speedTrace(values: number[]): string {
    const shown = values.slice(-40);
    if (shown.length < 2) return RESTING_BEAT;
    const top = Math.max(...shown, 1);
    const step = (BEAT_RIGHT - BEAT_LEFT) / (shown.length - 1);
    return shown
        .map((v, i) => `${i === 0 ? "M" : "L"} ${round(BEAT_LEFT + i * step)} ${round(BEAT_BASE + 8 - (v / top) * 26)}`)
        .join(" ");
}

const TONE_CLASS: Record<GaugeTone, string> = {
    ping: "text-ink",
    download: "text-primary",
    upload: "text-secondary",
    quiet: "text-line-strong",
};

interface SpeedGaugeProps {
    tone: GaugeTone;
    /** Fills the arc; 0 leaves it empty. */
    mbps: number;
    pings: number[];
    trace: number[];
    value: string;
    unit: string;
    caption: string;
}

export default function SpeedGauge({ tone, mbps, pings, trace, value, unit, caption }: SpeedGaugeProps) {
    const fraction = scaleFraction(mbps);
    const tip = pointAt(ARC_START + fraction * ARC_SWEEP, R);
    const beat = tone === "ping" ? pingBeats(pings) : tone === "download" || tone === "upload" ? speedTrace(trace) : RESTING_BEAT;
    const isWord = !/\d/.test(value);

    return (
        <svg viewBox="0 0 300 262" className="w-full h-full overflow-visible" aria-hidden="true">
            {/* Track */}
            <path d={arcPath(1)} fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" className="text-well" />

            {/* Scale: a tick for every mark, a number for every few */}
            {SCALE.map((mark, i) => {
                const angle = ARC_START + (i / (SCALE.length - 1)) * ARC_SWEEP;
                const major = LABELLED.has(mark);
                const a = pointAt(angle, R - 13);
                const b = pointAt(angle, R - (major ? 21 : 17));
                const label = pointAt(angle, R + 21);
                return (
                    <g key={mark}>
                        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeWidth={major ? 2 : 1.25} strokeLinecap="round" className="text-line-strong" />
                        {major && (
                            <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="600" className="fill-current text-muted">
                                {mark}
                            </text>
                        )}
                    </g>
                );
            })}

            {/* Live speed */}
            {fraction > 0 && (
                <g className={TONE_CLASS[tone]}>
                    <path d={arcPath(fraction)} fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" />
                    <circle cx={tip.x} cy={tip.y} r="10" strokeWidth="4" stroke="currentColor" className="fill-surface" />
                </g>
            )}

            {/* Heartbeat */}
            <path d={beat} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={TONE_CLASS[tone]} />

            {/* Reading */}
            <text
                x={CX}
                y={isWord ? 166 : 172}
                textAnchor="middle"
                fontSize={isWord ? 24 : 46}
                fontWeight="800"
                letterSpacing="-0.5"
                className="fill-current text-ink"
                style={{ fontVariantNumeric: "tabular-nums" }}
            >
                {value}
            </text>
            {unit && (
                <text x={CX} y="194" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-current text-muted">
                    {unit}
                </text>
            )}
            <text x={CX} y="216" textAnchor="middle" fontSize="10.5" fontWeight="700" letterSpacing="1.4" className="fill-current text-muted">
                {caption.toUpperCase()}
            </text>
        </svg>
    );
}
