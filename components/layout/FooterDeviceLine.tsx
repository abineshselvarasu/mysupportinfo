"use client";

import { useEffect, useState } from "react";
import { detectBrowserInfo, detectOSName } from "@/lib/device-detect";

/**
 * One line naming the visitor's own browser and system, read in the browser and never sent
 * anywhere. Shows the product working instead of describing it.
 */
export default function FooterDeviceLine() {
    const [device, setDevice] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        Promise.all([detectBrowserInfo(), detectOSName()])
            .then(([info, os]) => {
                if (cancelled || info.browserName.startsWith("Unknown")) return;
                const browser = [info.browserName, info.browserVersion].filter(Boolean).join(" ");
                setDevice(os && !os.startsWith("Unknown") ? `${browser} on ${os}` : browser);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    // Same height before and after detection, so the footer does not jump
    return (
        <p className="min-h-6 text-sm text-white/70 text-pretty">
            {device ? (
                <>
                    This page is open in <span className="font-semibold text-white">{device}</span>. We can see that much, and nothing leaves your browser until you choose to share it.
                </>
            ) : (
                "Everything is checked inside your browser, and nothing leaves it until you choose to share it."
            )}
        </p>
    );
}
