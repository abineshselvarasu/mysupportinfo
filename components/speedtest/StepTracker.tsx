import { Check } from "lucide-react";

export type StepKey = "ping" | "download" | "upload" | "done";

const STEPS: { key: StepKey; label: string; fill: string }[] = [
    { key: "ping", label: "Ping", fill: "bg-ink" },
    { key: "download", label: "Download", fill: "bg-primary" },
    { key: "upload", label: "Upload", fill: "bg-secondary" },
    { key: "done", label: "Done", fill: "bg-ink" },
];

interface StepTrackerProps {
    /** The step running now, or null before a test starts. */
    current: StepKey | null;
    /** How far the current step is, 0 to 1. */
    progress: number;
    /** All steps finished. */
    complete: boolean;
    /** The step the test stopped in, if it did not finish. */
    stoppedAt: StepKey | null;
}

/**
 * Four bars that fill in turn, each in the colour its result uses, so the step and the speed it
 * produced read as one. Labels sit under the bars; finished steps get a check.
 */
export default function StepTracker({ current, progress, complete, stoppedAt }: StepTrackerProps) {
    const currentIndex = complete ? STEPS.length : current ? STEPS.findIndex((s) => s.key === current) : -1;
    const stoppedIndex = stoppedAt ? STEPS.findIndex((s) => s.key === stoppedAt) : -1;

    return (
        <ol className="grid grid-cols-4 gap-2 w-full" aria-label="Test steps">
            {STEPS.map((step, i) => {
                const finished = i < currentIndex || (stoppedIndex >= 0 && i < stoppedIndex);
                const active = i === currentIndex && !complete;
                const stopped = i === stoppedIndex;
                const fill = finished ? 1 : active ? Math.min(1, Math.max(0.04, progress)) : 0;
                return (
                    <li key={step.key} aria-current={active ? "step" : undefined} className="space-y-2 min-w-0">
                        <div className="h-1.5 rounded-full bg-well overflow-hidden">
                            <div
                                className={`h-full rounded-full ${stopped ? "bg-red-500" : step.fill} motion-safe:transition-[width] motion-safe:duration-300 ease-out`}
                                style={{ width: `${(stopped ? Math.max(fill, 0.04) : fill) * 100}%` }}
                            />
                        </div>
                        <p
                            className={`flex items-center gap-1 text-xs truncate ${
                                stopped ? "text-red-700 dark:text-red-400 font-semibold" : active ? "text-ink font-semibold" : finished ? "text-ink" : "text-muted"
                            }`}
                        >
                            {finished && <Check size={12} strokeWidth={3} className="flex-shrink-0" aria-hidden="true" />}
                            <span className="truncate">{step.label}</span>
                            <span className="sr-only">{finished ? " finished" : active ? " in progress" : stopped ? " stopped" : ""}</span>
                        </p>
                    </li>
                );
            })}
        </ol>
    );
}
