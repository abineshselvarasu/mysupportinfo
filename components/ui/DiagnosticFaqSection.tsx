"use client";

import React, { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface DiagnosticFaqItem {
    q: string;
    a: string;
}

const EMAIL_SPLIT_RE = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;

/**
 * Renders plain-text FAQ answers with clickable mailto links for any email addresses
 * while preserving plain string values for JSON-LD structured data.
 */
function renderAnswerWithEmailLinks(text: string, isOpen: boolean): React.ReactNode {
    const parts = text.split(EMAIL_SPLIT_RE);
    if (parts.length === 1) return text;

    return parts.map((part, idx) =>
        idx % 2 === 1 ? (
            <a
                key={`${idx}-${part}`}
                href={`mailto:${part}`}
                tabIndex={isOpen ? undefined : -1}
                className="text-secondary-ink font-semibold hover:underline underline-offset-2"
            >
                {part}
            </a>
        ) : (
            <React.Fragment key={`${idx}-text`}>{part}</React.Fragment>
        )
    );
}

interface DiagnosticFaqSectionProps {
    title?: string;
    items: DiagnosticFaqItem[];
}

/**
 * Accessible FAQ disclosure list keeping all answers present in SSR HTML
 * via CSS grid-template-rows transitions so crawlers and screen readers see full content.
 */
export default function DiagnosticFaqSection({
    title = "Frequently Asked Questions",
    items,
}: DiagnosticFaqSectionProps) {
    const [openFaq, setOpenFaq] = useState<number | null>(0);
    const baseId = useId();

    return (
        <section className="space-y-4">
            {title && (
                <h2 className="text-fluid-h2 font-bold text-ink tracking-tight">
                    {title}
                </h2>
            )}
            <div className="bg-surface border border-line rounded-2xl divide-y divide-line overflow-hidden">
                {items.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    const btnId = `${baseId}-btn-${idx}`;
                    const panelId = `${baseId}-panel-${idx}`;

                    return (
                        <div key={item.q}>
                            <button
                                id={btnId}
                                type="button"
                                onClick={() => setOpenFaq(isOpen ? null : idx)}
                                aria-expanded={isOpen}
                                aria-controls={panelId}
                                className="w-full px-5 py-4 text-left flex justify-between items-center gap-4 hover:bg-hover/65 transition-colors cursor-pointer"
                            >
                                <span className="font-semibold text-ink text-sm sm:text-base">{item.q}</span>
                                <ChevronDown
                                    size={18}
                                    aria-hidden="true"
                                    className={`text-muted transition-transform duration-200 flex-shrink-0 ${
                                        isOpen ? "rotate-180 text-primary-ink" : ""
                                    }`}
                                />
                            </button>
                            <div
                                id={panelId}
                                role="region"
                                aria-labelledby={btnId}
                                className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                                }`}
                            >
                                <div className="overflow-hidden">
                                    <div
                                        className={`px-5 pb-5 pt-1 text-sm text-muted leading-relaxed transition-opacity duration-200 ${
                                            isOpen ? "opacity-100" : "opacity-0"
                                        }`}
                                    >
                                        {renderAnswerWithEmailLinks(item.a, isOpen)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
