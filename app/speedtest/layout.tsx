import { buildPageMetadata } from "@/lib/seo-metadata";
import { buildToolJsonLd } from "@/lib/seo-schema";
import { SPEEDTEST_FAQS, SPEEDTEST_HOWTO_STEPS } from "@/lib/speedtest-content";

export const metadata = buildPageMetadata({
    title: "Internet Speed Test – Download, Upload & Ping",
    description:
        "Free internet speed test. Measure download and upload speed, ping, jitter and latency under load in your browser, with no app and no sign-up.",
    path: "/speedtest",
});

export default function SpeedTestLayout({ children }: { children: React.ReactNode }) {
    const toolSchemas = buildToolJsonLd({
        name: "MySupportInfo Internet Speed Test",
        description:
            "Browser-based internet speed test that measures download speed, upload speed, ping, jitter and latency under load.",
        path: "/speedtest",
        breadcrumbLabel: "Speed Test",
        featureList: [
            "Download and upload speed in Mbps",
            "Ping and jitter",
            "Latency under load while downloading and uploading",
            "Results history kept only on your device",
            "Runs in the browser with no app or sign-up",
        ],
        faqs: SPEEDTEST_FAQS,
    });

    const howToSchema = {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: "How to Test Your Internet Speed",
        step: SPEEDTEST_HOWTO_STEPS.map((step) => ({ "@type": "HowToStep", ...step })),
        totalTime: "PT1M",
    };

    return (
        <>
            {[...toolSchemas, howToSchema].map((schema, idx) => (
                <script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
            ))}
            {children}
        </>
    );
}
