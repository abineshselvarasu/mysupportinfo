"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";

/** Shows a ready-made message with a button that copies it. */
export default function CopyableMessage({ message }: { message: string }) {
    const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

    const copy = async () => {
        setStatus((await copyToClipboard(message)) ? "copied" : "failed");
        setTimeout(() => setStatus("idle"), 2500);
    };

    return (
        <div className="bg-surface border border-line rounded-2xl overflow-hidden">
            <p className="p-5 sm:p-6 text-sm text-ink leading-relaxed whitespace-pre-line">{message}</p>
            <div className="px-5 sm:px-6 py-3.5 border-t border-line bg-well/40 flex items-center gap-3">
                <button
                    type="button"
                    onClick={copy}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-brand text-white font-semibold text-xs rounded-lg hover:opacity-95 transition-opacity cursor-pointer"
                >
                    {status === "copied" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    <span>{status === "copied" ? "Copied" : "Copy Message"}</span>
                </button>
                <span role="status" className="text-xs text-muted">
                    {status === "copied" && "Message copied. Paste it into your email or chat."}
                    {status === "failed" && "Copying was blocked. Select the text and copy it yourself."}
                </span>
            </div>
        </div>
    );
}
