"use client";

import { useEffect, useState } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/react";
import { CONSENT_UPDATED_EVENT, hasAnalyticsConsent } from "@/lib/consent";

/** Drops events once consent is withdrawn, and removes report data from page URLs. */
function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
    if (!hasAnalyticsConsent()) return null;
    const url = new URL(event.url);
    url.search = "";
    url.hash = "";
    return { ...event, url: url.toString() };
}

/** Loads Vercel Analytics only after the visitor accepts it. */
export default function ConsentAnalytics() {
    const [allowed, setAllowed] = useState(false);

    useEffect(() => {
        const update = () => setAllowed(hasAnalyticsConsent());
        update();
        window.addEventListener(CONSENT_UPDATED_EVENT, update);
        window.addEventListener("storage", update);
        return () => {
            window.removeEventListener(CONSENT_UPDATED_EVENT, update);
            window.removeEventListener("storage", update);
        };
    }, []);

    return allowed ? <Analytics beforeSend={beforeSend} /> : null;
}
