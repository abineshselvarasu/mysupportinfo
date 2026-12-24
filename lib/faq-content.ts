import type { DiagnosticFaqItem } from "@/components/ui/DiagnosticFaqSection";

/** Shared by the FAQ page and its FAQPage structured data, so both always match. */
export const SITE_FAQS: DiagnosticFaqItem[] = [
    {
        q: "What is bufferbloat and why does it cause lag in gaming and video calls?",
        a: "Bufferbloat is unwanted latency and jitter that occurs when network equipment (such as your home router or modem) buffers too many data packets. When large downloads or uploads saturate your bandwidth, packets sit waiting in oversized memory queues. High-priority packets—such as competitive gaming inputs, Discord voice data, or Zoom video streams—get stuck behind bulk transfers, causing sudden ping spikes.",
    },
    {
        q: "How does the Bufferbloat Test work?",
        a: "The test executes a multi-phase diagnostic: first it measures your idle round-trip ping, then saturates downstream bandwidth, then upstream bandwidth, and calculates how much latency climbed under load to award a grade from A+ to F. The grade uses the typical (median) added delay in whichever direction was worse.",
    },
    {
        q: "What is a good bufferbloat score and how can I fix a poor grade?",
        a: "A+ (up to 5 ms added under load) is ideal and A (up to 30 ms) is good for gaming and video calls. B (up to 60 ms) is fair for daily use. These are the same bands Waveform and other bufferbloat tests use. For C, D, or F grades, enable Smart Queue Management (SQM / CAKE / FQ-CoDel) on your router, cap QoS bandwidth slightly below max line speed, or switch from Wi-Fi to wired Ethernet.",
    },
    {
        q: "Do you store or log my IP address or personal data?",
        a: "No. Browser, hardware, and screen detection run inside your browser, and we have no database of IP addresses or reports. Your browser does contact outside services to look up your public IP and check for WebRTC leaks and ad blockers, and those services see your IP address. Page-view analytics load only if you accept them. The Privacy Policy lists every service.",
    },
    {
        q: "What is a WebRTC leak and how does MySupportInfo detect it?",
        a: "WebRTC lets browsers run voice and video calls directly, but STUN negotiation can occasionally expose your real local or public IP address even when connected to a VPN. MySupportInfo compares the addresses WebRTC reveals with the public IP websites already see, and warns you only when they differ.",
    },
    {
        q: "How do I share my technical diagnostic results with an IT support technician?",
        a: "Use 'Copy All Info' to paste a clean ticket summary into Zendesk, Jira, or email; use 'Share Link' to send a link that holds your report, with optional IP masking; or open 'Screenshot Report' to customize fields and export as a PNG image, PDF document, or CSV spreadsheet.",
    },
    {
        q: "Why does my detected RAM or CPU core count differ from my computer's exact specs?",
        a: "Modern browsers intentionally round hardware reporting to reduce cross-site fingerprinting. navigator.deviceMemory rounds RAM down to power-of-2 buckets (0.5, 1, 2, 4, or 8 GB) and typically caps at 8 GB—so a 12 GB device normally reports ~8 GB. Privacy browsers like Brave (Shields farbling) and anti-fingerprinting extensions can lower that further to ~4 GB. Firefox and Safari omit the API entirely. navigator.hardwareConcurrency reports logical CPU threads rather than physical cores.",
    },
    {
        q: "What is the difference between Screen Resolution and Viewport Size?",
        a: "Screen Resolution is the full display area reported by your OS, while Viewport Size is the active CSS pixel region available inside your browser window (which changes dynamically as you resize windows or zoom).",
    },
    {
        q: "How does MySupportInfo compare to MySupportDetails and other legacy tools?",
        a: "Instead of cluttering older tables with intrusive ads, MySupportInfo combines plain-English explanations, zero server data logging, interactive Bufferbloat testing, WebRTC VPN leak checks, and client-side PNG image, PDF, CSV, and link exports.",
    },
    {
        q: "Why does my bufferbloat grade differ from a standard throughput speed test?",
        a: "Traditional speed tests focus on peak Mbps transfer capacity on an empty connection. You can have gigabit throughput and still stutter on calls if your router buffers packets poorly under simultaneous uploads or downloads.",
    },
    {
        q: "Is MySupportInfo completely free for personal and team support use?",
        a: "Yes. MySupportInfo is free to open and share across IT helpdesks, QA teams, classrooms, and remote workers without accounts or paywalls.",
    },
    {
        q: "Which browsers and operating systems are supported?",
        a: "Chrome, Firefox, Safari, Microsoft Edge, Brave, Opera, and Vivaldi across Windows, macOS, Linux, ChromeOS, iOS, iPadOS, and Android.",
    },
    {
        q: "What should I do if my browser or operating system is detected incorrectly?",
        a: "Privacy blockers and spoofed User-Agent settings can alter reported headers. Use 'Report a detection issue' on the homepage or email report@mysupportinfo.com so we can refine detection heuristics.",
    },
];
