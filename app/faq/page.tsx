import Link from "next/link";
import { ChevronRight, ArrowLeft, ArrowRight } from "lucide-react";
import DiagnosticFaqSection from "@/components/ui/DiagnosticFaqSection";
import { SITE_FAQS } from "@/lib/faq-content";

export default function FAQPage() {
    return (
        <div className="bg-canvas text-ink pb-20">
            <div className="bg-brand text-white border-b border-white/10 py-12 sm:py-14">
                <div className="max-w-site mx-auto px-5 sm:px-6 space-y-4">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75 font-medium">
                        <Link href="/" className="hover:text-white transition-colors">Overview</Link>
                        <ChevronRight size={14} aria-hidden="true" />
                        <span className="text-white font-semibold" aria-current="page">Help &amp; FAQ</span>
                    </nav>
                    <div className="space-y-2 max-w-2xl">
                        <h1 className="text-fluid-hero font-extrabold text-white tracking-tight">
                            Frequently Asked Questions
                        </h1>
                        <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                            {SITE_FAQS.length} plain-English answers covering device detection, browser engines, bufferbloat lag, WebRTC leak checks, and privacy architecture.
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-site mx-auto px-5 sm:px-6 py-12 space-y-10">
                {/* Summary Topics Strip */}
                <div className="bg-surface border border-line rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-line grid grid-cols-1 sm:grid-cols-3">
                    {[
                        { label: "Bufferbloat & Latency", desc: "Why calls stutter under downloads and how router SQM/QoS eliminates spikes." },
                        { label: "Privacy & WebRTC", desc: "Local browser processing, STUN leak detection, and zero stored IP logs." },
                        { label: "Browser & Display Specs", desc: "Understanding viewport CSS pixels, DPR zoom scaling, and hardware limits." },
                    ].map((item) => (
                        <div key={item.label} className="p-5 space-y-1.5">
                            <h2 className="text-sm font-bold text-ink">{item.label}</h2>
                            <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
                        </div>
                    ))}
                </div>

                {/* FAQ Accordion */}
                <DiagnosticFaqSection title="Browse Questions & Answers" items={SITE_FAQS} />

                {/* Navigation Actions */}
                <div className="border-t border-line pt-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2.5">
                        <Link
                            href="/bufferbloat"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-foreground font-bold text-xs rounded-lg hover:bg-primary-dark transition-colors"
                        >
                            <span>Run Bufferbloat Test</span>
                            <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                        <Link
                            href="/privacy"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand text-white font-semibold text-xs rounded-lg hover:opacity-95 transition-opacity"
                        >
                            <span>Privacy Policy</span>
                        </Link>
                        <Link
                            href="/terms"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface text-ink border border-line-strong font-semibold text-xs rounded-lg hover:bg-hover transition-colors"
                        >
                            <span>Terms of Use</span>
                        </Link>
                    </div>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface text-ink border border-line-strong font-semibold text-xs rounded-lg hover:bg-hover transition-colors"
                    >
                        <ArrowLeft size={13} aria-hidden="true" />
                        <span>Back to Overview</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}
