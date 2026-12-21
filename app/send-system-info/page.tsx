import Link from "next/link";
import { ArrowRight, ChevronRight, ShieldAlert } from "lucide-react";
import DiagnosticFaqSection, { type DiagnosticFaqItem } from "@/components/ui/DiagnosticFaqSection";
import ResponsiveReferenceTable, { type ReferenceTableRow } from "@/components/ui/ResponsiveReferenceTable";
import { buildPageMetadata } from "@/lib/seo-metadata";
import { buildToolJsonLd } from "@/lib/seo-schema";
import { SITE_URL } from "@/lib/site-config";
import CopyableMessage from "./CopyableMessage";

const PATH = "/send-system-info";

export const metadata = buildPageMetadata({
    title: "Send System Info to IT Support",
    description:
        "Send your browser, system, screen and network details to IT support as a link, PDF, image or text. Free, with nothing to install, and you can hide your IP.",
    path: PATH,
});

const STEPS = [
    {
        title: "Open the report on the device with the problem",
        text: "Use the same browser too. A report from another device or browser shows the wrong details.",
    },
    {
        title: "Wait a few seconds for the checks to finish",
        text: "The report buttons become active when your network details are ready.",
    },
    {
        title: "Choose how to send it",
        text: "Share Link creates a web address, Screenshot Report saves an image, PDF or CSV file, and Copy All Info copies plain text, always with your IP address.",
    },
    {
        title: "Paste or attach it to your support ticket",
        text: "Add what you were doing, what went wrong and when it happened. The report cannot show that part.",
    },
];

const FORMAT_ROWS: ReferenceTableRow[] = [
    {
        id: "link",
        primary: "Share link",
        badge: "Email or chat",
        badgeTone: "emerald",
        description: "Opens your report in the technician's browser. Anyone who has the link can read it.",
    },
    {
        id: "text",
        primary: "Copied text",
        badge: "Support tickets",
        badgeTone: "emerald",
        description: "Pastes into Zendesk, Jira, email or live chat, and stays searchable.",
    },
    {
        id: "pdf",
        primary: "PDF",
        badge: "Records",
        badgeTone: "neutral",
        description: "A tidy file to attach, with text the technician can select and copy.",
    },
    {
        id: "png",
        primary: "PNG image",
        badge: "Quick look",
        badgeTone: "neutral",
        description: "Easy to view on a phone, but the text in it cannot be copied.",
    },
    {
        id: "csv",
        primary: "CSV file",
        badge: "Spreadsheets",
        badgeTone: "neutral",
        description: "Useful when IT compares many devices in Excel or Google Sheets.",
    },
];

const DETAILS = [
    { title: "Browser and version", text: "Shows whether an old or unsupported browser is causing the problem.", href: "/what-is-my-browser", link: "Check your browser" },
    { title: "Operating system", text: "Fixes for Windows, macOS, Android and iPhone are often different.", href: "/glossary", link: "How it is detected" },
    { title: "Screen and window size", text: "Explains cut-off buttons, blurry text and layouts that do not fit.", href: "/what-is-my-screen-resolution", link: "Check your screen" },
    { title: "IP address and provider", text: "Helps with blocked logins, VPN problems and company access rules.", href: "/what-is-my-ip", link: "Check your IP address" },
    { title: "Connection under load", text: "Shows why calls freeze even when your internet plan is fast.", href: "/bufferbloat", link: "Run the bufferbloat test" },
    { title: "Cookies and ad blockers", text: "Either one can stop a website from signing you in or loading fully.", href: "/faq", link: "Read the FAQ" },
];

const REQUEST_MESSAGE = `Hi,

To help us fix this faster, please send us your device details:

1. On the device with the problem, open ${SITE_URL}
2. Wait a few seconds, then select "Share Link"
3. Copy the link and reply with it here

There is nothing to install. The report includes your IP address and approximate location unless you choose "Hide IP & Location".

Please also tell us what you were doing when the problem happened, and any error message you saw.

Thank you`;

const FAQS: DiagnosticFaqItem[] = [
    {
        q: "How do I send my system information to IT support?",
        a: "Open MySupportInfo on the device with the problem, wait for the checks to finish, then select Share Link and send the copied link to your technician. You can also send an image, PDF, CSV file or plain text.",
    },
    {
        q: "Is it safe to share my system information?",
        a: "Your browser, screen and system details are generally low risk to share with a support team you trust. Your IP address and approximate location are more personal, so hide them before posting in a public forum. The report never includes your passwords, files or browsing history.",
    },
    {
        q: "Can the technician control my computer with this link?",
        a: "No. The link only shows a copy of the details from when you created it. It gives no access to your device and does not update afterwards.",
    },
    {
        q: "Do share links expire?",
        a: "No. The report is stored in the link itself, so it keeps working for anyone who has it and cannot be cancelled. Hide your IP address and location if you are not sure who will see it.",
    },
    {
        q: "Can I use this on a phone or tablet?",
        a: "Yes. It works in the browser on iPhone, iPad and Android as well as on computers. Some details, such as memory or battery level, are not available in every browser.",
    },
    {
        q: "What if IT needs more than this report shows?",
        a: "Websites cannot read serial numbers, installed programs, event logs or exact memory. On Windows, open System Information (msinfo32) for those. On a Mac, hold Option, open the Apple menu and choose System Information.",
    },
];

const schemas = buildToolJsonLd({
    name: "MySupportInfo: Send System Info to IT Support",
    description: "Free web tool for sending browser, system, screen and network details to an IT support team.",
    path: PATH,
    breadcrumbLabel: "Send System Info to IT Support",
    featureList: [
        "Send a report as a link, PNG image, PDF, CSV file or plain text",
        "Option to hide the IP address and location",
        "Ready-made message for IT teams to send to users",
    ],
    faqs: FAQS,
});

export default function SendSystemInfoPage() {
    return (
        <div className="bg-canvas text-ink pt-8 pb-20">
            {schemas.map((schema) => (
                <script
                    key={schema["@type"]}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
                />
            ))}

            <div className="max-w-site mx-auto px-5 sm:px-6 space-y-12">
                <div className="space-y-8">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-muted">
                        <Link href="/" className="hover:text-ink transition-colors">Overview</Link>
                        <ChevronRight size={14} aria-hidden="true" />
                        <span className="text-ink font-semibold" aria-current="page">Send System Info</span>
                    </nav>

                    <div className="space-y-5">
                        <div className="space-y-3">
                            <h1 className="text-fluid-hero font-extrabold text-ink tracking-tight leading-tight">
                                Send System Info to IT Support
                            </h1>
                            <p className="text-fluid-lead text-muted leading-relaxed max-w-2xl">
                                Give your technician your browser, system, screen and network details in one go. It is free, and there is nothing to install.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-foreground font-bold text-sm rounded-xl hover:bg-primary-dark transition-colors">
                                <span>Create My Report</span>
                                <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                            <a href="#for-it-teams" className="inline-flex items-center px-5 py-2.5 bg-surface border border-line-strong text-ink font-semibold text-sm rounded-xl hover:bg-hover transition-colors">
                                I Work in IT
                            </a>
                        </div>
                    </div>
                </div>

                <section className="space-y-5">
                    <h2 className="text-fluid-h2 font-bold text-ink tracking-tight">How to send your details</h2>
                    <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
                        {STEPS.map((step, index) => (
                            <li key={step.title} className="flex items-start gap-3">
                                <span className="size-7 rounded-full bg-well border border-line text-xs font-mono font-bold flex items-center justify-center flex-shrink-0" aria-hidden="true">
                                    {index + 1}
                                </span>
                                <div className="space-y-1">
                                    <h3 className="font-bold text-ink text-sm sm:text-base">{step.title}</h3>
                                    <p className="text-sm text-muted leading-relaxed">{step.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                <section className="space-y-4">
                    <h2 className="text-fluid-h2 font-bold text-ink tracking-tight">Which format should you send?</h2>
                    <ResponsiveReferenceTable
                        headers={["Format", "Best for", "Good to know"]}
                        mobileSummaryLabel="Report formats"
                        caption="Report formats and when to use each one"
                        rows={FORMAT_ROWS}
                    />
                </section>

                <section className="bg-surface border border-line rounded-2xl p-6 sm:p-8 flex items-start gap-4">
                    <ShieldAlert size={22} className="text-primary-ink flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-2">
                        <h2 className="text-lg font-bold text-ink">Before you share</h2>
                        <p className="text-sm text-muted leading-relaxed">
                            Only send your report to a support team you contacted yourself. If someone calls or messages you unexpectedly and asks for it, contact the company through its official website first. Posting on a forum, Discord or GitHub? Choose <strong className="text-ink">Hide IP &amp; Location</strong>. The{" "}
                            <Link href="/privacy" className="text-secondary-ink font-semibold hover:underline">Privacy Policy</Link> explains how your data is handled.
                        </p>
                    </div>
                </section>

                <section className="space-y-5">
                    <div className="space-y-2">
                        <h2 className="text-fluid-h2 font-bold text-ink tracking-tight">What IT support needs, and why</h2>
                        <p className="text-sm text-muted leading-relaxed max-w-2xl">
                            One report covers everything here except the connection test, which you run separately.
                        </p>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-6">
                        {DETAILS.map((item) => (
                            <div key={item.title} className="border-t border-line pt-4 space-y-1.5">
                                <dt className="font-bold text-ink text-sm">{item.title}</dt>
                                <dd className="text-sm text-muted leading-relaxed">
                                    {item.text}{" "}
                                    <Link href={item.href} className="text-secondary-ink font-semibold hover:underline">{item.link}</Link>
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section id="for-it-teams" className="space-y-4 scroll-mt-24">
                    <div className="space-y-2">
                        <h2 className="text-fluid-h2 font-bold text-ink tracking-tight">For IT teams: a message you can send</h2>
                        <p className="text-sm text-muted leading-relaxed max-w-2xl">
                            Paste this into a ticket reply, a saved response or your help page. Your users do not need an account, and neither do you.
                        </p>
                    </div>
                    <CopyableMessage message={REQUEST_MESSAGE} />
                </section>

                <DiagnosticFaqSection title="Questions about sending system info" items={FAQS} />
            </div>
        </div>
    );
}
