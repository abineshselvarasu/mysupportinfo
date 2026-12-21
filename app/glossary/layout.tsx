import { buildPageMetadata } from "@/lib/seo-metadata";
import { SITE_URL } from "@/lib/site-config";

const GLOSSARY_DESCRIPTION =
  "How MySupportInfo detects your browser, IP address, display and hardware, and why browsers round memory, so a 12 GB computer may show 8 GB or 4 GB.";

export const metadata = buildPageMetadata({
    title: "Parameter Glossary & How Data Is Detected",
    description:
        GLOSSARY_DESCRIPTION,
    path: "/glossary",
});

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
