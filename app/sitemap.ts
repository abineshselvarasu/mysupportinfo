import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-config';

export const dynamic = 'force-static';

/** Change a date only when that page's visible content changes, so search engines can trust it. */
const PAGES = [
    { path: '', updated: '2026-12-21' },
    { path: '/send-system-info', updated: '2026-12-21' },
    { path: '/what-is-my-browser', updated: '2026-12-21' },
    { path: '/what-is-my-ip', updated: '2026-12-21' },
    { path: '/what-is-my-screen-resolution', updated: '2026-12-21' },
    { path: '/speedtest', updated: '2026-12-24' },
    { path: '/bufferbloat', updated: '2026-12-21' },
    { path: '/glossary', updated: '2026-12-21' },
    { path: '/faq', updated: '2026-12-21' },
    { path: '/about', updated: '2026-12-21' },
    { path: '/privacy', updated: '2026-12-21' },
    { path: '/terms', updated: '2026-11-28' },
];

export default function sitemap(): MetadataRoute.Sitemap {
    return PAGES.map(({ path, updated }) => ({ url: `${SITE_URL}${path}`, lastModified: updated }));
}
