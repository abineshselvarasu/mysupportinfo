import { buildPageMetadata } from "@/lib/seo-metadata";
import { SITE_FAQS } from "@/lib/faq-content";

export const metadata = buildPageMetadata({
    title: "Device Info & Bufferbloat FAQ",
    description:
        "Answers about testing and fixing bufferbloat, router SQM and CAKE settings, browser detection, WebRTC leaks and how MySupportInfo handles your data.",
    path: "/faq",
});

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
