"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { X, CheckCircle2, Cookie } from "lucide-react";
import { useModalDialog } from "@/components/ui/useModalDialog";
import { CONSENT_UPDATED_EVENT, COOKIE_PREFS_KEY } from "@/lib/consent";
import { IP_CACHE_KEY, IP_CACHE_TTL } from "@/lib/network-detect";

interface CookiePreferences {
    necessary: boolean;
    analytics: boolean;
    marketing: boolean;
    timestamp: string;
}

const CHOICES = [
    { allow: true, title: "Count my visits", text: "Helps us see which pages people find useful." },
    { allow: false, title: "Don\u2019t count my visits", text: "Everything on the site still works the same." },
];

const THEME_LABELS: Record<string, string> = { light: "Light", dark: "Dark", system: "Same as your device" };

/** Reads what this site has saved in the browser, so the dialog can show the real values. */
function readSavedItems(): { label: string; value: string }[] {
    let theme = "Nothing saved";
    let ipLookup = "Nothing saved";
    let choice = "Nothing saved";
    try {
        theme = THEME_LABELS[localStorage.getItem("msi_theme") || ""] || theme;

        const lookup = JSON.parse(sessionStorage.getItem(IP_CACHE_KEY) || "null");
        if (lookup) {
            const minutesLeft = Math.ceil((lookup.ts + IP_CACHE_TTL - Date.now()) / 60000);
            ipLookup = minutesLeft > 0 ? `Reused for ${minutesLeft} more min` : "Cleared when you close this tab";
        }

        const prefs: CookiePreferences | null = JSON.parse(localStorage.getItem(COOKIE_PREFS_KEY) || "null");
        if (prefs) {
            const date = new Date(prefs.timestamp).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
            choice = `${prefs.analytics ? "Count" : "Don\u2019t count"}, set ${date}`;
        }
    } catch {
        // Storage is blocked or unreadable, so show what was read before the error
    }
    return [
        { label: "Color theme", value: theme },
        { label: "Your IP address result", value: ipLookup },
        { label: "This choice", value: choice },
    ];
}

export function CookiePreferencesButton({
    className = "",
    children,
}: {
    className?: string;
    children?: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={() => {
                if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("open-cookie-preferences"));
                }
            }}
            className={className || "hover:text-white transition-colors underline underline-offset-4 cursor-pointer text-left"}
        >
            {children || "Cookie Preferences"}
        </button>
    );
}

export default function CookieManager() {
    const [isOpen, setIsOpen] = useState(false);
    const [showBanner, setShowBanner] = useState(false);
    /** Null until the visitor has chosen. */
    const [analytics, setAnalytics] = useState<boolean | null>(null);
    const [savedItems, setSavedItems] = useState<{ label: string; value: string }[]>([]);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    useEffect(() => {
        try {
            const stored = localStorage.getItem(COOKIE_PREFS_KEY);
            if (stored) {
                const parsed: CookiePreferences = JSON.parse(stored);
                setAnalytics(parsed.analytics === true);
            } else {
                const timer = setTimeout(() => setShowBanner(true), 1200);
                return () => clearTimeout(timer);
            }
        } catch {
            // fallback if storage disabled
        }
    }, []);

    useEffect(() => {
        const handleOpen = () => {
            setSavedItems(readSavedItems());
            setIsOpen(true);
        };
        window.addEventListener("open-cookie-preferences", handleOpen);
        return () => window.removeEventListener("open-cookie-preferences", handleOpen);
    }, []);

    const dialogRef = useModalDialog(isOpen, () => setIsOpen(false));

    const savePreferences = useCallback((enableAnalytics: boolean) => {
        const prefs: CookiePreferences = {
            necessary: true,
            analytics: enableAnalytics,
            marketing: false,
            timestamp: new Date().toISOString(),
        };

        try {
            localStorage.setItem(COOKIE_PREFS_KEY, JSON.stringify(prefs));
            window.dispatchEvent(new CustomEvent(CONSENT_UPDATED_EVENT, { detail: prefs }));
        } catch {
            // storage disabled
        }

        setAnalytics(enableAnalytics);
        setShowBanner(false);
        setIsOpen(false);
        setToastMessage(enableAnalytics ? "Saved. Your visits are counted." : "Saved. Your visits are not counted.");
        setTimeout(() => setToastMessage(null), 2500);
    }, []);

    return (
        <>
            {/* Compact Bottom-Centered Strip */}
            {showBanner && !isOpen && (
                <div className="fixed bottom-3 inset-x-0 z-40 px-3 pointer-events-none flex justify-center">
                    <div
                        role="region"
                        aria-label="Cookie consent banner"
                        className="pointer-events-auto w-full max-w-3xl bg-surface text-ink border border-line-strong rounded-xl px-4 py-2.5 shadow-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
                    >
                        <div className="flex items-start sm:items-center justify-between gap-2.5 flex-1 min-w-0">
                            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                                <Cookie size={16} className="text-primary-ink flex-shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                                <p className="text-xs text-muted leading-snug">
                                    <strong className="text-ink font-semibold">Privacy Notice:</strong>{" "}
                                    Essential session storage only plus optional anonymous page analytics—zero ad tracking.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowBanner(false)}
                                aria-label="Dismiss banner"
                                className="sm:hidden text-muted hover:text-ink p-1 rounded-md transition-colors cursor-pointer flex-shrink-0"
                            >
                                <X size={15} aria-hidden="true" />
                            </button>
                        </div>

                        <div className="flex items-center justify-end gap-2 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowBanner(false);
                                    window.dispatchEvent(new CustomEvent("open-cookie-preferences"));
                                }}
                                className="text-xs font-medium text-muted hover:text-ink transition-colors underline underline-offset-2 cursor-pointer px-1.5"
                            >
                                Customize
                            </button>
                            <button
                                type="button"
                                onClick={() => savePreferences(false)}
                                className="px-3 py-1.5 rounded-lg border border-line-strong text-ink text-xs font-semibold hover:bg-hover transition-colors cursor-pointer whitespace-nowrap"
                            >
                                Reject
                            </button>
                            <button
                                type="button"
                                onClick={() => savePreferences(true)}
                                className="px-3.5 py-1.5 rounded-lg bg-primary text-foreground text-xs font-bold hover:bg-primary-dark transition-colors cursor-pointer whitespace-nowrap"
                            >
                                Accept
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowBanner(false)}
                                aria-label="Dismiss banner"
                                className="hidden sm:inline-flex text-muted hover:text-ink p-1 rounded-md transition-colors cursor-pointer"
                            >
                                <X size={15} aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Preferences Dialog: a bottom sheet on phones, centred on larger screens */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cookie-preferences-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setIsOpen(false);
                    }}
                >
                    <div
                        ref={dialogRef}
                        tabIndex={-1}
                        className="focus:outline-none animate-dialog-in bg-surface text-ink rounded-t-3xl sm:rounded-3xl shadow-elevated max-w-xl w-full max-h-[90vh] overflow-y-auto"
                    >
                        <div className="p-6 sm:p-8 space-y-6">
                            <div className="flex items-start justify-between gap-4">
                                <div className="space-y-2">
                                    <h2 id="cookie-preferences-title" className="text-fluid-h2 font-extrabold text-ink">
                                        Can we count your visits?
                                    </h2>
                                    <p className="text-sm text-muted leading-relaxed">
                                        We use Cloudflare Web Analytics to count page views and measure page speed, with your country, browser and device type. It sets no cookies and never includes your report.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    aria-label="Close cookie preferences"
                                    className="-mt-1.5 -mr-1.5 p-2 rounded-lg text-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer flex-shrink-0"
                                >
                                    <X size={20} aria-hidden="true" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {CHOICES.map((choice) => {
                                    const selected = analytics === choice.allow;
                                    return (
                                        <button
                                            key={choice.title}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() => savePreferences(choice.allow)}
                                            className={`flex flex-col items-start text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer ${
                                                selected
                                                    ? "border-secondary bg-secondary/10"
                                                    : "border-line-strong dark:border-white/25 hover:border-secondary dark:hover:border-secondary hover:bg-hover/50"
                                            }`}
                                        >
                                            <span className="font-bold text-base text-ink">{choice.title}</span>
                                            <span className="text-xs text-muted leading-relaxed mt-1">{choice.text}</span>
                                            {selected && (
                                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary-ink mt-3">
                                                    <CheckCircle2 size={14} aria-hidden="true" />
                                                    Your current choice
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="bg-well/50 border-t border-line p-6 sm:px-8 space-y-4">
                            <div className="space-y-1">
                                <h3 className="text-sm font-bold text-ink">Saved in your browser right now</h3>
                                <p className="text-xs text-muted leading-relaxed">
                                    The site needs these to work, so they are always on.
                                </p>
                            </div>
                            <dl className="divide-y divide-line text-xs">
                                {savedItems.map((item) => (
                                    <div key={item.label} className="flex items-baseline justify-between gap-4 py-2">
                                        <dt className="text-muted">{item.label}</dt>
                                        <dd className="font-semibold text-ink text-right">{item.value}</dd>
                                    </div>
                                ))}
                            </dl>
                            <p className="text-xs text-muted leading-relaxed">
                                We never use ads or ad trackers.{" "}
                                <Link
                                    href="/privacy"
                                    onClick={() => setIsOpen(false)}
                                    className="text-secondary-ink font-semibold hover:underline"
                                >
                                    Read the Privacy Policy
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {toastMessage && (
                <div
                    role="status"
                    className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-brand text-white border border-white/15 px-4 py-2 rounded-lg shadow-elevated text-xs font-semibold flex items-center gap-2"
                >
                    <CheckCircle2 size={14} className="text-primary" aria-hidden="true" />
                    <span>{toastMessage}</span>
                </div>
            )}
        </>
    );
}
