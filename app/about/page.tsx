import Link from "next/link";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo-metadata";
import { ORGANIZATION_ID } from "@/lib/seo-schema";
import { SITE_OWNER, SITE_URL } from "@/lib/site-config";

export const metadata = buildPageMetadata({
    title: "About: What It Does and Who Runs It",
    description:
        "MySupportInfo is a free tool that shows your device, browser and network details so you can send them to IT support. See how it works and who runs it.",
    path: "/about",
});

const aboutSchema = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "AboutPage",
            name: "About MySupportInfo",
            url: `${SITE_URL}/about`,
            mainEntity: { "@id": ORGANIZATION_ID },
        },
        {
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "About", item: `${SITE_URL}/about` },
            ],
        },
    ],
};

const linkClass = "text-secondary-ink font-semibold hover:underline";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="space-y-3 pb-8 border-b border-line last:border-b-0">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <div className="text-muted text-sm leading-relaxed space-y-3">{children}</div>
    </section>
);

export default function AboutPage() {
    return (
        <div className="bg-canvas text-ink pb-20">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }} />

            <div className="bg-brand text-white border-b border-white/10 py-12 sm:py-14">
                <div className="max-w-site mx-auto px-5 sm:px-6 space-y-4">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75 font-medium">
                        <Link href="/" className="hover:text-white transition-colors">Overview</Link>
                        <ChevronRight size={14} aria-hidden="true" />
                        <span className="text-white font-semibold" aria-current="page">About</span>
                    </nav>
                    <div className="space-y-2">
                        <h1 className="text-fluid-hero font-extrabold text-white tracking-tight">About MySupportInfo</h1>
                        <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
                            MySupportInfo, also written My Support Info, is a free website that shows the details IT support usually asks for and helps you send them in one go.
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-site mx-auto px-5 sm:px-6 py-12 space-y-8">
                <Section title="What it does">
                    <p>
                        Support requests often stall on questions like &ldquo;Which browser are you using?&rdquo; or &ldquo;What is your screen size?&rdquo; MySupportInfo answers them on one page, with nothing to install and no account.
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5">
                        <li>
                            See your <Link href="/what-is-my-browser" className={linkClass}>browser and system</Link>,{" "}
                            <Link href="/what-is-my-ip" className={linkClass}>public IP address</Link> and{" "}
                            <Link href="/what-is-my-screen-resolution" className={linkClass}>screen resolution</Link>.
                        </li>
                        <li>
                            Find out whether your connection lags when it is busy with the{" "}
                            <Link href="/bufferbloat" className={linkClass}>bufferbloat test</Link>.
                        </li>
                        <li>Send a report as a link, image, PDF, CSV file or plain text, with your IP address and location hidden if you prefer. See <Link href="/send-system-info" className={linkClass}>how to send it to IT support</Link>.</li>
                    </ul>
                </Section>

                <Section title="Who runs it">
                    <p>
                        MySupportInfo is built and maintained by {SITE_OWNER}. It is not connected to Apple, Microsoft or any other company&rsquo;s support service, and it cannot open a support ticket for you.
                    </p>
                </Section>

                <Section title="How accurate it is">
                    <p>
                        Browsers limit what a website can see. Memory is rounded, for example, and location is estimated from your IP address. The{" "}
                        <Link href="/glossary" className={linkClass}>glossary</Link> explains where each value comes from and when to double-check it on your device.
                    </p>
                </Section>

                <Section title="How your data is handled">
                    <p>
                        Your device details are read in your browser, and we never save your report. Some checks, such as finding your public IP address, contact outside services. The{" "}
                        <Link href="/privacy" className={linkClass}>Privacy Policy</Link> lists every one.
                    </p>
                </Section>

                <Section title="Contact">
                    <p>
                        For questions, email <a href="mailto:contact@mysupportinfo.com" className={linkClass}>contact@mysupportinfo.com</a>. If a detail looks wrong, email{" "}
                        <a href="mailto:report@mysupportinfo.com" className={linkClass}>report@mysupportinfo.com</a>.
                    </p>
                </Section>

                <Link href="/" className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-line-strong text-ink rounded-lg text-xs font-semibold hover:bg-hover transition-colors">
                    <ArrowLeft size={13} aria-hidden="true" />
                    <span>Back to Overview</span>
                </Link>
            </div>
        </div>
    );
}
