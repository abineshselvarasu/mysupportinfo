import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site-config";

const GLOSSARY_DESCRIPTION =
  "Plain-English parameter glossary explaining how MySupportInfo detects browser, IP, display, HDR, GPU, CPU architecture, and why browsers round RAM (e.g., 12 GB showing as 8 GB or 4 GB).";

export const metadata: Metadata = {
  title: "Parameter Glossary & How Data Is Detected",
  description: GLOSSARY_DESCRIPTION,
  keywords: [
    "device info glossary",
    "how browser detection works",
    "why navigator.deviceMemory shows 4GB or 8GB",
    "browser rounded RAM",
    "WebRTC leak detection explained",
    "UA client hints architecture",
    "performance.memory vs system RAM",
    "MySupportInfo parameter glossary",
  ],
  alternates: { canonical: "/glossary" },
  openGraph: {
    type: "website",
    title: "Parameter Glossary & How Data Is Detected | MySupportInfo",
    description: GLOSSARY_DESCRIPTION,
    url: "/glossary",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "MySupportInfo Parameter Glossary & How Data Is Detected",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Parameter Glossary & How Data Is Detected | MySupportInfo",
    description: GLOSSARY_DESCRIPTION,
    images: ["/og-image.png"],
  },
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: SITE_URL,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Parameter Glossary",
      item: `${SITE_URL}/glossary`,
    },
  ],
};

export default function GlossaryLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {children}
    </>
  );
}
