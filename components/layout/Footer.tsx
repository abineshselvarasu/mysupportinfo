import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AskAI from "@/components/ui/AskAI";
import CookieManager, { CookiePreferencesButton } from "@/components/ui/CookieManager";
import FooterDeviceLine from "@/components/layout/FooterDeviceLine";

/** Grouped by what visitors came to do: test the network, check the device, get help, read the rules. */
const LINK_GROUPS = [
    {
        title: "Network tests",
        links: [
            { href: "/speedtest", label: "Internet Speed Test" },
            { href: "/what-is-my-ip", label: "What Is My IP Address" },
            { href: "/bufferbloat", label: "Bufferbloat Latency Test" },
        ],
    },
    {
        title: "Device Tools",
        links: [
            { href: "/", label: "Device Overview" },
            { href: "/send-system-info", label: "Send Info to IT Support" },
            { href: "/what-is-my-browser", label: "What Is My Browser" },
            { href: "/what-is-my-screen-resolution", label: "What Is My Screen Size" },
        ],
    },
    {
        title: "Help",
        links: [
            { href: "/faq", label: "Help & FAQ" },
            { href: "/glossary", label: "Parameter Glossary" },
            { href: "/about", label: "About MySupportInfo" },
        ],
    },
    {
        title: "Legal",
        links: [
            { href: "/privacy", label: "Privacy Policy" },
            { href: "/terms", label: "Terms of Use" },
        ],
    },
];

const LINK_CLASS =
    "inline-block py-1 text-sm text-white/70 hover:text-white underline-offset-4 hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm";

/** The heartbeat from the logo, drawn as the line between the call to action and the links. */
function PulseRule() {
    return (
        <div className="flex items-center" aria-hidden="true">
            <span className="h-px w-8 sm:w-12 bg-white/15" />
            <svg viewBox="0 0 64 24" className="h-6 w-16 flex-shrink-0 text-primary" fill="none">
                <path
                    d="M0 12 H16 L22 5 L28 19 L34 7 L39 15 L42 12 H64"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            <span className="h-px flex-1 bg-white/15" />
        </div>
    );
}

export default function Footer() {
    return (
        <footer role="contentinfo" className="w-full bg-brand text-white">
            <div className="max-w-site mx-auto px-5 sm:px-6">
                {/* The one thing to do from here */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-end pt-14 pb-10">
                    <div className="md:col-span-7 space-y-3">
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-balance">
                            Something not working? Send IT your device details in one link.
                        </h2>
                        <FooterDeviceLine />
                    </div>
                    <div className="md:col-span-5 flex flex-wrap gap-3 md:justify-end">
                        <Link
                            href="/send-system-info"
                            className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-foreground font-bold text-sm rounded-xl hover:bg-primary-dark active:scale-[0.98] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                            Send System Info
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        <Link
                            href="/speedtest"
                            className="inline-flex items-center px-5 py-3 border border-white/20 text-white font-semibold text-sm rounded-xl hover:bg-white/10 active:scale-[0.98] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                            Test My Speed
                        </Link>
                    </div>
                </div>

                <PulseRule />

                {/* Where else to go */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10 py-10">
                    {LINK_GROUPS.map((group) => (
                        <nav key={group.title} aria-label={group.title}>
                            <h2 className="text-sm font-bold text-primary">{group.title}</h2>
                            <ul className="mt-3 space-y-1">
                                {group.links.map((link) => (
                                    <li key={link.href}>
                                        <Link href={link.href} className={LINK_CLASS}>
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                                {group.title === "Help" && (
                                    <li>
                                        <a
                                            href="mailto:report@mysupportinfo.com?subject=Detection%20Error%20Report%20-%20MySupportInfo"
                                            className={`${LINK_CLASS} !text-accent hover:!text-white`}
                                        >
                                            Report a Detection Issue
                                        </a>
                                    </li>
                                )}
                                {group.title === "Legal" && (
                                    <li>
                                        <CookiePreferencesButton className={`${LINK_CLASS} cursor-pointer text-left`} />
                                    </li>
                                )}
                            </ul>
                        </nav>
                    ))}
                </div>

                {/* Signature line */}
                <div className="border-t border-white/10 py-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    {/* Centred, not baseline-aligned: the small text otherwise sits low beside the larger name */}
                    <p className="flex flex-wrap items-center gap-x-1.5 text-xs leading-none text-white/60">
                        <span>&copy; {new Date().getFullYear()}</span>
                        <span className="font-extrabold tracking-tight leading-none text-white">
                            MySupport<span className="text-primary">Info</span>
                            <span className="text-xs font-normal tracking-normal text-white/60">.</span>
                        </span>
                        <span>All rights reserved.</span>
                    </p>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-xs text-white/60">Ask AI about us</span>
                        <AskAI variant="dark" compact />
                    </div>
                </div>
            </div>
            <CookieManager />
        </footer>
    );
}
