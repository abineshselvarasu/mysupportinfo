import type { Metadata } from "next";
import { SITE_FAQS } from "@/lib/faq-content";

export const metadata: Metadata = {
  title: "Bufferbloat & Device Info FAQ – Latency & Privacy Help",
  description:
    "Expert answers on testing & fixing bufferbloat, router SQM/CAKE settings, browser detection, WebRTC leaks, and our zero-data-logging privacy policy.",
  keywords: [
    "bufferbloat FAQ",
    "what is bufferbloat",
    "how to fix bufferbloat",
    "bufferbloat test questions",
    "router SQM guide",
    "CAKE algorithm router",
    "MySupportInfo privacy",
    "device detection FAQ",
    "WebRTC leak explained",
    "what is my browser FAQ",
    "mysupportdetails comparison",
    "network latency help",
  ],
  alternates: { canonical: "/faq" },
  openGraph: {
    type: "website",
    title: "Bufferbloat & Device Info FAQ – Latency & Privacy Help",
    description:
      "Expert answers on testing & fixing bufferbloat, router SQM/CAKE settings, browser detection, WebRTC leaks, and our zero-data-logging privacy policy.",
    url: "/faq",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "MySupportInfo FAQ" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bufferbloat & Device Info FAQ – Latency & Privacy Help",
    description:
      "Expert answers on testing & fixing bufferbloat, router SQM/CAKE settings, browser detection, WebRTC leaks, and our zero-data-logging privacy policy.",
    images: ["/og-image.png"],
  },
};

export default function FAQLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: SITE_FAQS.map((faq) => ({
              "@type": "Question",
              name: faq.q,
              acceptedAnswer: { "@type": "Answer", text: faq.a },
            })),
          }),
        }}
      />
      {children}
    </>
  );
}
