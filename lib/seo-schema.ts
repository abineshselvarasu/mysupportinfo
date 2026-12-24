import type { DiagnosticFaqItem } from "@/components/ui/DiagnosticFaqSection";
import { SITE_ALTERNATE_NAMES, SITE_NAME, SITE_OWNER, SITE_URL } from "@/lib/site-config";

const BASE_URL = SITE_URL;

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

/** Describes the brand on every page so search engines link all of them to one organization. */
export const SITE_SCHEMA = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "Organization",
            "@id": ORGANIZATION_ID,
            name: SITE_NAME,
            alternateName: SITE_ALTERNATE_NAMES,
            url: SITE_URL,
            logo: `${SITE_URL}/logo-icon-512.png`,
            email: "contact@mysupportinfo.com",
            founder: { "@type": "Person", name: SITE_OWNER },
        },
        {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: SITE_NAME,
            alternateName: SITE_ALTERNATE_NAMES,
            url: `${SITE_URL}/`,
            publisher: { "@id": ORGANIZATION_ID },
        },
    ],
};

/** Describes the main dashboard. Used on the homepage only. */
export const HOME_APP_SCHEMA = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    description:
        "Free web page that shows your browser, operating system, IP address, screen and hardware details, and packages them into a report you can send to IT support.",
    applicationCategory: "UtilityApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires a modern browser with JavaScript enabled",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: [
        "Report as a share link, PNG image, PDF, CSV file or plain text",
        "Option to hide the IP address and location in reports",
        "Browser, operating system, screen and hardware details",
        "Public IPv4 and IPv6 address, internet provider and WebRTC leak check",
        "Bufferbloat test with a grade from A+ to F",
    ],
    publisher: { "@id": ORGANIZATION_ID },
};

export interface ToolSchemaOptions {
    name: string;
    description: string;
    path: string;
    breadcrumbLabel: string;
    featureList: string[];
    faqs: DiagnosticFaqItem[];
}

/**
 * Builds consistent JSON-LD structured data (FAQPage, WebApplication, BreadcrumbList)
 * for dedicated tool routes so Google Rich Results and AI search engines see complete context.
 */
export function buildToolJsonLd({
    name,
    description,
    path,
    breadcrumbLabel,
    featureList,
    faqs,
}: ToolSchemaOptions) {
    const fullUrl = `${BASE_URL}${path}`;

    return [
        {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name,
            url: fullUrl,
            description,
            applicationCategory: "UtilityApplication",
            operatingSystem: "Any",
            browserRequirements: "Requires a modern browser with JavaScript enabled",
            offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
            },
            featureList,
            publisher: { "@id": ORGANIZATION_ID },
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
                {
                    "@type": "ListItem",
                    position: 1,
                    name: "Home",
                    item: BASE_URL,
                },
                {
                    "@type": "ListItem",
                    position: 2,
                    name: breadcrumbLabel,
                    item: fullUrl,
                },
            ],
        },
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: {
                    "@type": "Answer",
                    text: item.a,
                },
            })),
        },
    ];
}
