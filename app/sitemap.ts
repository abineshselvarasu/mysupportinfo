import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-config';

const LAST_MODIFIED = new Date('2026-12-21T00:00:00.000Z');

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        {
            url: SITE_URL,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'daily',
            priority: 1.0,
        },
        {
            url: `${SITE_URL}/what-is-my-browser`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${SITE_URL}/what-is-my-ip`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${SITE_URL}/what-is-my-screen-resolution`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${SITE_URL}/bufferbloat`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${SITE_URL}/glossary`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'monthly',
            priority: 0.8,
        },
        {
            url: `${SITE_URL}/faq`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${SITE_URL}/privacy`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'monthly',
            priority: 0.4,
        },
        {
            url: `${SITE_URL}/terms`,
            lastModified: LAST_MODIFIED,
            changeFrequency: 'monthly',
            priority: 0.4,
        },
    ];
}
