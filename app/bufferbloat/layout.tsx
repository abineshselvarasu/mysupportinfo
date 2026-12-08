import type { Metadata } from "next";
import { BUFFERBLOAT_FAQS, BUFFERBLOAT_HOWTO_STEPS } from "@/lib/bufferbloat-content";
import { buildToolJsonLd } from "@/lib/seo-schema";

const TITLE = "Bufferbloat Test – Loaded Latency & Lag Fix";
const DESCRIPTION =
  "Run a free bufferbloat test to measure unloaded vs loaded ping and jitter. Get an A–F router grade and fix Valorant/LoL lag spikes or Zoom freezes.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "bufferbloat test",
    "buffer test",
    "bloat test",
    "bufferbloat",
    "what is bufferbloat",
    "how to fix bufferbloat",
    "bufferbloat latency test",
    "network latency under load",
    "loaded latency test",
    "ping spike test",
    "valorant desync fix",
    "league of legends lag spikes",
    "gaming lag test",
    "jitter test",
    "router bufferbloat fix",
    "sqm bufferbloat",
    "cake algorithm router",
    "fq_codel",
    "unloaded vs loaded ping",
    "discord lag test",
    "zoom freezing fix",
    "wifi latency test",
    "waveform bufferbloat alternative",
    "mysupportinfo bufferbloat",
    "network quality grade",
  ],
  alternates: { canonical: "/bufferbloat" },
  openGraph: {
    type: "website",
    title: TITLE,
    description: DESCRIPTION,
    url: "/bufferbloat",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "MySupportInfo Bufferbloat Test" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },
};

export default function BufferbloatLayout({ children }: { children: React.ReactNode }) {
  const toolSchemas = buildToolJsonLd({
    name: "MySupportInfo Bufferbloat Test",
    description:
      "Free online bufferbloat test and loaded latency diagnostic tool. Measures idle ping, download bloat, upload bloat, and packet jitter to grade router queue management from A to F.",
    path: "/bufferbloat",
    breadcrumbLabel: "Bufferbloat Test",
    featureList: [
      "Real-time download and upload saturation testing",
      "Unloaded baseline ping vs loaded latency comparison",
      "Bufferbloat score and A to F router grading",
      "Live interactive bandwidth and latency telemetry charts",
      "Gaming lag diagnostics (Valorant, League of Legends, CS2) and SQM/CAKE/QoS router guide",
      "Zero data logging, 100% browser-based execution",
    ],
    faqs: BUFFERBLOAT_FAQS,
  });

  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to Run a Bufferbloat Test and Fix Loaded Latency",
    description:
      "Follow these steps to measure your internet connection's loaded ping spikes and optimize SQM or QoS router settings.",
    step: BUFFERBLOAT_HOWTO_STEPS.map((step) => ({
      "@type": "HowToStep",
      position: step.position,
      name: step.name,
      text: step.text,
    })),
    tool: [
      { "@type": "HowToTool", name: "Web Browser (Chrome, Firefox, Safari, Edge)" },
      { "@type": "HowToTool", name: "Home Router Admin Interface" },
    ],
    totalTime: "PT2M",
  };

  return (
    <>
      {[...toolSchemas, howToSchema].map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      {children}
    </>
  );
}
