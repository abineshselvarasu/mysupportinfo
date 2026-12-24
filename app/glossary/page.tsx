import Link from "next/link";
import { ChevronRight, ArrowLeft, ArrowRight, ShieldCheck, Cpu, Globe, Monitor, Lock } from "lucide-react";

interface GlossaryEntry {
    id: string;
    name: string;
    api: string;
    scope: "Local browser only" | "Public IP lookup";
    summary: string;
    note?: string;
}

interface GlossaryGroup {
    id: string;
    title: string;
    icon: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
    description: string;
    entries: GlossaryEntry[];
}

const GLOSSARY_GROUPS: GlossaryGroup[] = [
    {
        id: "hardware",
        title: "Hardware & Memory",
        icon: Cpu,
        description:
            "Browser sandboxes restrict exact hardware serials and memory totals to prevent device fingerprinting. All values below reflect what standard Web APIs expose locally.",
        entries: [
            {
                id: "device-memory",
                name: "Device Memory (Browser-Rounded RAM)",
                api: "navigator.deviceMemory",
                scope: "Local browser only",
                summary:
                    "Reports approximate RAM rounded down to a coarse power-of-2 bucket (0.25, 0.5, 1, 2, 4, or 8 GB) and is historically capped at 8 GB on Chromium browsers.",
                note:
                    "Why 12 GB RAM can show ~4 GB or ~8 GB: On standard Chrome/Edge, 12 GB rounds down to 8 GB. If you see ~4 GB on a 12 GB or 16 GB computer, privacy protections like Brave Shields fingerprinting farbling or anti-fingerprinting browser extensions are intentionally lowering the reported bucket. Firefox and Safari omit this API entirely.",
            },
            {
                id: "cpu-threads",
                name: "CPU Logical Threads",
                api: "navigator.hardwareConcurrency",
                scope: "Local browser only",
                summary:
                    "Returns the number of logical processor threads available to the browser (including hyperthreaded/SMT cores), which can be higher than physical core count.",
                note: "Privacy browsers may cap or randomize thread counts to reduce uniqueness.",
            },
            {
                id: "cpu-architecture",
                name: "CPU Architecture & Bitness",
                api: "navigator.userAgentData.getHighEntropyValues(['architecture', 'bitness'])",
                scope: "Local browser only",
                summary:
                    "Identifies processor family (such as x86 or arm) and 32-bit vs 64-bit mode on Chromium browsers to help IT teams confirm the right installer build.",
                note: "Firefox and Safari do not implement UA Client Hints and display 'Not exposed'.",
            },
            {
                id: "js-heap",
                name: "Tab JS Memory (JS Heap)",
                api: "performance.memory (Chromium)",
                scope: "Local browser only",
                summary:
                    "Measures JavaScript heap memory used by this single browser tab versus the browser's per-tab JS heap limit.",
                note: "This is NOT your computer's installed RAM—it only reflects memory allocated inside the current tab.",
            },
            {
                id: "graphics-apis",
                name: "Graphics APIs (WebGL 2 / WebGPU)",
                api: "canvas.getContext('webgl2') & navigator.gpu",
                scope: "Local browser only",
                summary:
                    "Checks whether modern 2D/3D hardware-acceleration APIs are available in your browser without triggering permission prompts.",
            },
            {
                id: "gpu-renderer",
                name: "Graphics Card (GPU Renderer)",
                api: "WebGL WEBGL_debug_renderer_info",
                scope: "Local browser only",
                summary:
                    "Queries the active graphics renderer string (for example Apple Silicon, NVIDIA, AMD, Intel, or software fallback like SwiftShader).",
                note: "A software renderer like SwiftShader usually indicates hardware acceleration is disabled in browser settings.",
            },
            {
                id: "battery",
                name: "Touch Points & Battery Status",
                api: "navigator.maxTouchPoints & navigator.getBattery()",
                scope: "Local browser only",
                summary:
                    "Reports maximum simultaneous touch contacts and, when supported on Chromium devices, current charge percentage and AC charging state.",
            },
        ],
    },
    {
        id: "display",
        title: "Display & Input",
        icon: Monitor,
        description:
            "Screen values show real hardware pixels alongside the scaled size apps use, helping troubleshoot clipped layouts, blurry text, and multi-monitor scaling bugs.",
        entries: [
            {
                id: "resolution-dpr",
                name: "Screen Resolution, Color Depth & DPR",
                api: "window.screen & window.devicePixelRatio",
                scope: "Local browser only",
                summary:
                    "Multiplies the scaled screen size browsers report by the pixel ratio (DPR) to show the real hardware resolution, so a 1920 × 1080 laptop at 125% scaling shows 1920 × 1080, not 1536 × 864. Also reads bits per pixel (typically 24-bit or 30-bit).",
                note: "Browser zoom also changes DPR, so the hardware resolution is exact only at 100% zoom (Ctrl+0, or Cmd+0 on a Mac).",
            },
            {
                id: "viewport",
                name: "CSS Viewport & Orientation",
                api: "window.innerWidth / innerHeight & screen.orientation",
                scope: "Local browser only",
                summary:
                    "Measures the usable pixel area inside the browser window right now and updates live as you resize or rotate the device.",
            },
            {
                id: "hdr-pointer",
                name: "HDR Dynamic Range & Pointer Type",
                api: "matchMedia('(dynamic-range: high)') & matchMedia('(pointer: ...)')",
                scope: "Local browser only",
                summary:
                    "Checks whether your browser and monitor report High Dynamic Range (HDR) support and whether your primary pointer is precise (mouse/trackpad) or coarse (touchscreen).",
            },
        ],
    },
    {
        id: "network",
        title: "Network & Connection",
        icon: Globe,
        description:
            "Public IP diagnostics require client-side lookups to external IP/ASN reflection endpoints; all measurements happen straight from your browser with zero server-side logging.",
        entries: [
            {
                id: "public-ip",
                name: "Public IPv4 / IPv6 & ISP",
                api: "Client-side IP lookup (api64.ipify.org / ipapi.co)",
                scope: "Public IP lookup",
                summary:
                    "Determines your outward-facing IP addresses, internet provider (ISP/ASN), and approximate city/region derived from routing registries.",
                note: "Only your browser talks to these lookup endpoints; MySupportInfo keeps zero database logs of visitor IPs.",
            },
            {
                id: "webrtc-leak",
                name: "WebRTC Leak Check",
                api: "RTCPeerConnection ICE candidates (STUN)",
                scope: "Public IP lookup",
                summary:
                    "Inspects browser WebRTC ICE candidates to check whether your real public IP or local LAN address is exposed outside an active VPN tunnel.",
            },
            {
                id: "bufferbloat",
                name: "Bufferbloat (Loaded Latency)",
                api: "Multi-phase HTTP timing via /api/speedtest",
                scope: "Local browser only",
                summary:
                    "Compares idle round-trip ping against latency under concurrent download and upload streams to grade router queueing delay from A+ to F, using the median added delay in the worse direction.",
            },
        ],
    },
    {
        id: "privacy",
        title: "Browser & Privacy Signals",
        icon: Lock,
        description:
            "Preference headers and heuristics that help explain broken embeds, privacy opt-outs, and VPN/proxy routing during remote support calls.",
        entries: [
            {
                id: "browser-os",
                name: "Browser Name, Version & OS",
                api: "navigator.userAgentData & navigator.userAgent",
                scope: "Local browser only",
                summary:
                    "Combines modern User-Agent Client Hints with deterministic UA parsing (plus Brave API detection) to identify browser engine, major version, and OS platform.",
            },
            {
                id: "gpc-dnt",
                name: "Global Privacy Control (GPC) & Do Not Track",
                api: "navigator.globalPrivacyControl & navigator.doNotTrack",
                scope: "Local browser only",
                summary:
                    "Reads browser-exposed privacy preference signals telling websites whether you opt out of tracking or data sharing.",
            },
            {
                id: "adblock-vpn",
                name: "Ad Blocker & VPN/Proxy Heuristics",
                api: "DOM bait probe + ASN keyword check",
                scope: "Local browser only",
                summary:
                    "Uses lightweight heuristics to flag active content blockers (which can hide widgets on support portals), and VPNs: the provider name and ASN are matched against VPN services and the hosting networks they rent, and the IP location's time zone is compared with the device clock. These are strong signs, not proof.",
            },
        ],
    },
];

export default function GlossaryPage() {
    return (
        <div className="bg-canvas text-ink pb-20">
            <div className="bg-brand text-white border-b border-white/10 py-12 sm:py-14">
                <div className="max-w-site mx-auto px-5 sm:px-6 space-y-4">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75 font-medium">
                        <Link href="/" className="hover:text-white transition-colors">Overview</Link>
                        <ChevronRight size={14} aria-hidden="true" />
                        <span className="text-white font-semibold" aria-current="page">Parameter Glossary</span>
                    </nav>
                    <div className="space-y-2 max-w-3xl">
                        <h1 className="text-fluid-hero font-extrabold text-white tracking-tight">
                            Parameter Glossary &amp; How Data Is Detected
                        </h1>
                        <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                            Every metric shown on MySupportInfo comes from standard Web APIs inside your browser. Here is exactly where each value comes from, whether it stays local, and why browsers intentionally round sensitive numbers like RAM.
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-site mx-auto px-5 sm:px-6 py-12 space-y-10">
                {/* Quick Callout: Why 12 GB RAM Can Show ~4 GB or ~8 GB */}
                <div className="bg-surface border border-line rounded-2xl p-6 sm:p-7 space-y-3">
                    <div className="flex items-center gap-2 text-secondary-ink">
                        <ShieldCheck size={18} aria-hidden="true" />
                        <h2 className="text-base sm:text-lg font-bold text-ink">
                            Why does my 12 GB or 16 GB computer show ~4 GB or ~8 GB RAM?
                        </h2>
                    </div>
                    <p className="text-sm text-muted leading-relaxed">
                        No website can read your real physical RAM. Chrome, Edge, and Brave expose{" "}
                        <code className="px-1.5 py-0.5 rounded bg-well border border-line font-mono text-xs text-ink">
                            navigator.deviceMemory
                        </code>
                        , which rounds RAM <strong className="text-ink">down to a power of 2</strong> (
                        <code className="px-1 py-0.5 rounded bg-well border border-line font-mono text-xs text-ink">
                            0.25, 0.5, 1, 2, 4, 8
                        </code>
                        ) and typically caps at <strong className="text-ink">8 GB</strong>. Under normal Chrome settings, 12 GB rounds down to <strong className="text-ink">~8 GB</strong>.
                    </p>
                    <p className="text-sm text-muted leading-relaxed">
                        If your 12 GB device shows <strong className="text-ink">~4 GB</strong>, it is almost always caused by{" "}
                        <strong className="text-ink">anti-fingerprinting protection</strong>—such as{" "}
                        <strong className="text-ink">Brave Shields farbling</strong> or a privacy extension—perturbing the reported bucket so trackers cannot uniquely identify your computer. Firefox and Safari hide this API altogether and display <code className="px-1 py-0.5 rounded bg-well border border-line font-mono text-xs text-ink">Not exposed</code>.
                    </p>
                </div>

                {/* Jump Navigation */}
                <div className="flex flex-wrap gap-2">
                    {GLOSSARY_GROUPS.map((group) => (
                        <a
                            key={group.id}
                            href={`#${group.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:border-line-strong hover:bg-hover transition-colors"
                        >
                            <span>{group.title}</span>
                        </a>
                    ))}
                </div>

                {/* Grouped Glossary Sections */}
                <div className="space-y-10">
                    {GLOSSARY_GROUPS.map((group) => {
                        const Icon = group.icon;
                        return (
                            <section key={group.id} id={group.id} className="space-y-4 scroll-mt-24">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <Icon size={18} className="text-secondary-ink" aria-hidden="true" />
                                        <h2 className="text-fluid-h2 font-bold text-ink tracking-tight">
                                            {group.title}
                                        </h2>
                                    </div>
                                    <p className="text-sm text-muted max-w-3xl leading-relaxed">
                                        {group.description}
                                    </p>
                                </div>

                                <div className="bg-surface border border-line rounded-2xl divide-y divide-line overflow-hidden">
                                    {group.entries.map((entry) => (
                                        <article key={entry.id} id={entry.id} className="p-5 sm:p-6 space-y-2 scroll-mt-24">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <h3 className="text-base font-bold text-ink">
                                                    {entry.name}
                                                </h3>
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-2xs font-semibold border w-fit ${
                                                        entry.scope === "Local browser only"
                                                            ? "bg-well border-line text-ink"
                                                            : "bg-secondary/10 border-secondary/30 text-secondary-ink"
                                                    }`}
                                                >
                                                    {entry.scope}
                                                </span>
                                            </div>
                                            <div>
                                                <code className="inline-block px-2 py-0.5 rounded bg-well border border-line font-mono text-xs text-muted break-all">
                                                    {entry.api}
                                                </code>
                                            </div>
                                            <p className="text-sm text-muted leading-relaxed">
                                                {entry.summary}
                                            </p>
                                            {entry.note && (
                                                <p className="text-xs text-ink/90 bg-well/60 border border-line rounded-lg px-3.5 py-2.5 leading-relaxed">
                                                    {entry.note}
                                                </p>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </div>

                {/* Bottom Navigation */}
                <div className="border-t border-line pt-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2.5">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-foreground font-bold text-xs rounded-lg hover:bg-primary-dark transition-colors"
                        >
                            <span>Run Live Diagnostics</span>
                            <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                        <Link
                            href="/faq"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand text-white font-semibold text-xs rounded-lg hover:opacity-95 transition-opacity"
                        >
                            <span>Help &amp; FAQ</span>
                        </Link>
                        <Link
                            href="/privacy"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface text-ink border border-line-strong font-semibold text-xs rounded-lg hover:bg-hover transition-colors"
                        >
                            <span>Privacy Policy</span>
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
