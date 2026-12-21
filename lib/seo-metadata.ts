import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site-config";

interface PageMetadataOptions {
    /** Without the brand name, which is added after it. Keep to about 44 characters. */
    title: string;
    /** Keep to about 155 characters so search results show it in full. */
    description: string;
    path: string;
    /** Uses the title exactly as written, for titles that already include the brand name. */
    absoluteTitle?: boolean;
}

/** Builds matching search, Open Graph and Twitter metadata for one page. */
export function buildPageMetadata({ title, description, path, absoluteTitle = false }: PageMetadataOptions): Metadata {
    const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
    return {
        title: { absolute: fullTitle },
        description,
        alternates: { canonical: path },
        openGraph: {
            type: "website",
            siteName: SITE_NAME,
            title: fullTitle,
            description,
            url: path,
            images: [{ url: "/og-image.png", width: 1200, height: 630, alt: `${SITE_NAME} device and network diagnostics` }],
        },
        twitter: {
            card: "summary_large_image",
            title: fullTitle,
            description,
            images: ["/og-image.png"],
        },
    };
}
