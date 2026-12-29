"use client";

import { useEffect } from "react";
import { CONSENT_UPDATED_EVENT, hasAnalyticsConsent } from "@/lib/consent";

const SCRIPT_ID = "cf-web-analytics";

/** Public site token from Cloudflare Web Analytics. Without it, nothing loads. */
const TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

/**
 * Loads Cloudflare Web Analytics only after the visitor accepts it. Keep automatic setup off in
 * the Cloudflare dashboard: it adds the script to every page without asking.
 */
export default function ConsentAnalytics() {
    useEffect(() => {
        if (!TOKEN) return;
        const update = () => {
            const loaded = document.getElementById(SCRIPT_ID) !== null;
            const allowed = hasAnalyticsConsent();
            if (allowed && !loaded) {
                const script = document.createElement("script");
                script.id = SCRIPT_ID;
                script.type = "module";
                script.src = "https://static.cloudflareinsights.com/beacon.min.js";
                script.dataset.cfBeacon = JSON.stringify({ token: TOKEN });
                document.body.appendChild(script);
            } else if (!allowed && loaded) {
                // The script has no off switch, so load the page again without it
                window.location.reload();
            }
        };
        update();
        window.addEventListener(CONSENT_UPDATED_EVENT, update);
        window.addEventListener("storage", update);
        return () => {
            window.removeEventListener(CONSENT_UPDATED_EVENT, update);
            window.removeEventListener("storage", update);
        };
    }, []);

    return null;
}
