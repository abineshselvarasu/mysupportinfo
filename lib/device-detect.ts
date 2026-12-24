type NavigatorWithHints = Navigator & {
    brave?: { isBrave?: () => Promise<boolean> };
    globalPrivacyControl?: boolean;
    deviceMemory?: number;
    gpu?: unknown;
    userAgentData?: {
        platform?: string;
        getHighEntropyValues?: (
            hints: string[]
        ) => Promise<{ platform?: string; platformVersion?: string; architecture?: string; bitness?: string }>;
    };
};

type PerformanceWithMemory = Performance & {
    memory?: {
        usedJSHeapSize: number;
        totalJSHeapSize: number;
        jsHeapSizeLimit: number;
    };
};

export interface BrowserDetectionResult {
    browserName: string;
    browserVersion: string;
    engine: string;
}

/**
 * Formats devicePixelRatio without IEEE-754 float noise (e.g. 90% zoom -> "0.9x").
 */
export function formatDPR(raw?: number): string {
    const val = typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : 1;
    return `${Number(val.toFixed(2))}x`;
}

/**
 * Normalizes ScreenOrientation type into a clean human-readable label.
 */
export function getScreenOrientation(): string {
    if (typeof screen === "undefined") return "Unknown";
    return (
        screen.orientation?.type
            ?.replace("-primary", "")
            .replace("-secondary", " (alt)") || "Unknown"
    );
}

/**
 * Reads navigator.globalPrivacyControl (GPC) opt-out signal cleanly.
 */
export function detectGlobalPrivacyControl(): string {
    if (typeof navigator === "undefined") return "Not Set";
    const nav = navigator as NavigatorWithHints;
    return nav.globalPrivacyControl === true ? "ENABLED" : "Not Set";
}

/**
 * Formats navigator.deviceMemory honestly to reflect W3C power-of-2 rounding
 * and anti-fingerprinting caps/perturbation (e.g. 12 GB reporting as 8 GB or 4 GB).
 */
export function formatDeviceMemory(): string {
    if (typeof navigator === "undefined") return "Not exposed";
    const mem = (navigator as NavigatorWithHints).deviceMemory;
    return typeof mem === "number" && Number.isFinite(mem) && mem > 0
        ? `~${mem} GB (browser-rounded)`
        : "Not exposed";
}

/**
 * Reads CPU architecture and bitness via Chromium User-Agent Client Hints.
 */
export async function detectCpuArchitecture(): Promise<string> {
    if (typeof navigator === "undefined") return "Not exposed";
    const nav = navigator as NavigatorWithHints;
    try {
        const hints = await nav.userAgentData?.getHighEntropyValues?.([
            "architecture",
            "bitness",
        ]);
        const arch = hints?.architecture?.trim();
        const bitness = hints?.bitness?.trim();
        if (arch && bitness) return `${arch} (${bitness}-bit)`;
        if (arch) return arch;
        if (bitness) return `${bitness}-bit`;
    } catch {
        // High-entropy hints unavailable or blocked
    }
    return "Not exposed";
}

/**
 * Checks CSS dynamic-range media query for HDR display support.
 */
export function detectHdrSupport(): string {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return "Unknown";
    }
    try {
        return window.matchMedia("(dynamic-range: high)").matches
            ? "HDR Supported"
            : "SDR (Standard)";
    } catch {
        return "Unknown";
    }
}

/**
 * Detects primary pointing input precision via CSS Interaction Media Features.
 */
export function detectPointerType(): string {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return "Unknown";
    }
    try {
        if (window.matchMedia("(pointer: fine)").matches) {
            return "Fine (Mouse / Trackpad)";
        }
        if (window.matchMedia("(pointer: coarse)").matches) {
            return "Coarse (Touch)";
        }
        if (window.matchMedia("(pointer: none)").matches) {
            return "None";
        }
    } catch {
        // Ignore unsupported matchMedia query
    }
    return "Unknown";
}

/**
 * Reports browser graphics API availability (WebGL 2 / WebGL 1 and WebGPU)
 * without triggering extra permission prompts.
 */
export function detectGraphicsCapabilities(): string {
    if (typeof document === "undefined" || typeof navigator === "undefined") {
        return "Unknown";
    }
    const apis: string[] = [];
    try {
        const canvas = document.createElement("canvas");
        if (canvas.getContext("webgl2")) {
            apis.push("WebGL 2");
        } else if (canvas.getContext("webgl")) {
            apis.push("WebGL 1");
        }
    } catch {
        // WebGL disabled or blocked
    }
    if ("gpu" in navigator && Boolean((navigator as NavigatorWithHints).gpu)) {
        apis.push("WebGPU");
    }
    return apis.length > 0 ? apis.join(" · ") : "Unavailable";
}

/**
 * Reads Chromium's non-standard performance.memory JS tab heap statistics.
 * Note: represents JavaScript heap for this browser tab only, not physical RAM.
 */
export function detectJsHeapMemory(): string {
    if (typeof performance === "undefined") return "Not exposed";
    const mem = (performance as PerformanceWithMemory).memory;
    if (!mem || !Number.isFinite(mem.jsHeapSizeLimit) || mem.jsHeapSizeLimit <= 0) {
        return "Not exposed";
    }
    const usedMb = Math.round(mem.usedJSHeapSize / (1024 * 1024));
    const limitMb = Math.round(mem.jsHeapSizeLimit / (1024 * 1024));
    return `${usedMb.toLocaleString()} MB used / ${limitMb.toLocaleString()} MB limit`;
}

function platformToOS(platform: string, ua: string): string | null {
    const value = platform.toLowerCase();
    const touchPoints = typeof navigator !== "undefined" ? navigator.maxTouchPoints : 0;

    if (value.includes("android")) return "Android";
    if (value.includes("ios") || value.includes("iphone") || value.includes("ipad")) return "iOS";
    if (value.includes("mac")) return ua.includes("Macintosh") && touchPoints > 1 ? "iPadOS" : "macOS";
    if (value.includes("win")) return "Windows";
    if (value.includes("chrome os") || value.includes("cros")) return "ChromeOS";
    if (value.includes("linux")) return /Android/i.test(ua) ? "Android" : "Linux";
    return null;
}

/**
 * Adds the OS release to its name. Client Hints give the real version; the User-Agent
 * string is only used where browsers still report it truthfully.
 */
export function describeOS(name: string, ua: string, hintVersion = ""): string {
    const parts = hintVersion.split(".").map((n) => Number.parseInt(n, 10));
    const major = parts[0];
    const hasHint = Number.isFinite(major);
    const minor = parts[1] > 0 ? `.${parts[1]}` : "";

    if (name === "Windows") {
        // Client Hints report the Windows API contract version: 13+ is Windows 11, 1-12 is Windows 10
        if (hasHint && major >= 13) return "Windows 11";
        if (hasHint && major >= 1) return "Windows 10";
        if (hasHint) return "Windows 8.1 or older";
        // The User-Agent says "NT 10.0" on both Windows 10 and 11
        if (/Windows NT 10\.0/.test(ua)) return "Windows 10 or 11";
        if (/Windows NT 6\.[23]/.test(ua)) return "Windows 8";
        if (/Windows NT 6\.1/.test(ua)) return "Windows 7";
        return name;
    }
    if (name === "macOS") {
        // The macOS version in the User-Agent is frozen at 10.15.7, so only hints are reliable
        return hasHint && major >= 10 ? `macOS ${major}${minor}` : name;
    }
    if (name === "Android") {
        if (hasHint && major > 0) return `Android ${major}${minor}`;
        const version = ua.match(/Android (\d+(?:\.\d+)?)/)?.[1];
        // Chrome sends a fixed "Android 10; K" to hide the real version
        return version && !/Android 10; K\)/.test(ua) ? `Android ${version}` : name;
    }
    if (name === "iOS" || name === "iPadOS") {
        // From version 26 Safari freezes the OS number but keeps its own version in step with it
        const safari = ua.match(/Version\/(\d+)(?:\.(\d+))?/);
        if (safari && Number(safari[1]) >= 26) return `${name} ${safari[1]}${Number(safari[2]) > 0 ? `.${safari[2]}` : ""}`;
        const os = ua.match(/(?:iPhone )?OS (\d+)_(\d+)/);
        const isFrozenDesktopUa = ua.includes("Macintosh");
        return os && !isFrozenDesktopUa ? `${name} ${os[1]}${Number(os[2]) > 0 ? `.${os[2]}` : ""}` : name;
    }
    return name;
}

/**
 * Detects the operating system and its version using User-Agent Client Hints,
 * with User-Agent and platform fallbacks.
 */
export async function detectOSName(uaArg?: string): Promise<string> {
    if (typeof navigator === "undefined") return "Unknown OS";
    const ua = uaArg ?? navigator.userAgent;
    const nav = navigator as NavigatorWithHints;

    try {
        const hints = await nav.userAgentData?.getHighEntropyValues?.(["platform", "platformVersion"]);
        const osFromHints = platformToOS(hints?.platform || nav.userAgentData?.platform || "", ua);
        if (osFromHints) return describeOS(osFromHints, ua, hints?.platformVersion);
    } catch {
        // Ignore unavailable high-entropy hints
    }

    let name = platformToOS(navigator.platform || "", ua);
    if (!name || name === "Linux" || name === "iOS") {
        if (/Android/i.test(ua)) name = "Android";
        else if (/iPad/i.test(ua)) name = "iPadOS";
        else if (/iPhone|iPod/i.test(ua)) name = "iOS";
        else if (/Windows NT|Win64|Win32/i.test(ua)) name = "Windows";
        else if (/CrOS/i.test(ua)) name = "ChromeOS";
        else if (/Macintosh|Mac OS X/i.test(ua)) name = navigator.maxTouchPoints > 1 ? "iPadOS" : "macOS";
        else if (/Linux/i.test(ua)) name = "Linux";
    }
    return name ? describeOS(name, ua) : "Unknown OS";
}

/** Reads the graphics card name through WebGL. */
export function detectGpuRenderer(): string {
    try {
        const gl = document.createElement("canvas").getContext("webgl");
        const info = gl?.getExtension("WEBGL_debug_renderer_info");
        if (gl && info) return String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    } catch {
        // WebGL disabled or blocked
    }
    return "Unknown";
}

/** Checks for an ad blocker with a hidden bait element, then a request to Google's ad server. */
export async function detectAdBlocker(timeoutMs = 3000): Promise<string> {
    let timedOut = false;
    try {
        const bait = document.createElement("div");
        bait.className = "ad ads advert banner adsbox ad-banner ad-placement";
        bait.style.cssText = "position:absolute;left:-9999px;height:1px;width:1px;opacity:0;";
        document.body.appendChild(bait);
        await new Promise((r) => setTimeout(r, 120));
        const hidden = bait.offsetHeight === 0 || window.getComputedStyle(bait).display === "none";
        bait.remove();
        if (hidden) return "Detected";
    } catch {
        return "Not Detected";
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => {
        timedOut = true;
        ctrl.abort();
    }, timeoutMs);
    try {
        await fetch("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js", {
            method: "HEAD",
            mode: "no-cors",
            cache: "no-store",
            signal: ctrl.signal,
        });
        return "Not Detected";
    } catch {
        // A slow network is not evidence of an ad blocker
        return timedOut ? "Not Detected" : "Detected";
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Detects browser product name, version, and rendering engine consistently across all routes.
 */
export async function detectBrowserInfo(uaArg?: string): Promise<BrowserDetectionResult> {
    if (typeof navigator === "undefined") {
        return { browserName: "Unknown Browser", browserVersion: "", engine: "Unknown" };
    }

    const ua = uaArg ?? navigator.userAgent;
    let browserName = "Unknown";
    let browserVersion = "";
    let engine = "Unknown";

    if (ua.includes("Edg/") || ua.includes("Edge/") || ua.includes("EdgA/") || ua.includes("EdgiOS/")) {
        browserName = "Microsoft Edge";
        browserVersion = ua.match(/(?:Edg|Edge|EdgA|EdgiOS)\/(\d+)/)?.[1] || "";
        engine = ua.includes("EdgiOS/") ? "WebKit" : "Blink (Chromium)";
    } else if (ua.includes("SamsungBrowser/")) {
        browserName = "Samsung Internet";
        browserVersion = ua.match(/SamsungBrowser\/(\d+)/)?.[1] || "";
        engine = "Blink";
    } else if (ua.includes("YaBrowser/")) {
        browserName = "Yandex Browser";
        browserVersion = ua.match(/YaBrowser\/(\d+)/)?.[1] || "";
        engine = "Blink";
    } else if (ua.includes("UCBrowser/")) {
        browserName = "UC Browser";
        browserVersion = ua.match(/UCBrowser\/(\d+)/)?.[1] || "";
        engine = "Blink";
    } else if (ua.includes("DuckDuckGo/")) {
        browserName = "DuckDuckGo";
        browserVersion = ua.match(/DuckDuckGo\/(\d+)/)?.[1] || "";
        engine = /Macintosh|iPhone|iPad/i.test(ua) ? "WebKit" : "Blink";
    } else if (ua.includes("Vivaldi/")) {
        browserName = "Vivaldi";
        browserVersion = ua.match(/Vivaldi\/(\d+)/)?.[1] || "";
        engine = "Blink";
    } else if (ua.includes("OPR/") || ua.includes("OPT/")) {
        browserName = "Opera";
        browserVersion = ua.match(/(?:OPR|OPT)\/(\d+)/)?.[1] || "";
        engine = ua.includes("OPT/") ? "WebKit" : "Blink";
    } else if (ua.includes("Opera Mini") || ua.includes("OPiOS/")) {
        browserName = "Opera Mini";
        browserVersion = ua.match(/(?:Opera Mini|OPiOS)\/(\d+)/)?.[1] || "";
        engine = ua.includes("OPiOS/") ? "WebKit" : "Presto / Blink";
    } else if (ua.includes("CriOS/")) {
        browserName = "Chrome";
        browserVersion = ua.match(/CriOS\/(\d+)/)?.[1] || "";
        engine = "WebKit (iOS)";
    } else if (ua.includes("FxiOS/")) {
        browserName = "Firefox";
        browserVersion = ua.match(/FxiOS\/(\d+)/)?.[1] || "";
        engine = "WebKit (iOS)";
    } else if (ua.includes("Firefox/")) {
        browserName = "Firefox";
        browserVersion = ua.match(/Firefox\/(\d+)/)?.[1] || "";
        engine = "Gecko";
    } else if (ua.includes("Silk/")) {
        browserName = "Amazon Silk";
        browserVersion = ua.match(/Silk\/(\d+)/)?.[1] || "";
        engine = "Blink";
    } else if (ua.includes("Chrome/")) {
        browserName = "Chrome";
        browserVersion = ua.match(/Chrome\/(\d+)/)?.[1] || "";
        engine = "Blink";
    } else if (ua.includes("Safari/")) {
        browserName = "Safari";
        browserVersion = ua.match(/Version\/(\d+)/)?.[1] || "";
        engine = "WebKit";
    }

    const nav = navigator as NavigatorWithHints;
    if (nav.brave?.isBrave) {
        try {
            if (await nav.brave.isBrave()) {
                browserName = "Brave";
                engine = "Blink (Chromium)";
            }
        } catch {
            // Ignore blocked Brave detection
        }
    }

    return { browserName, browserVersion, engine };
}

/**
 * Screen size in real hardware pixels, plus the scaled size the operating system gives
 * apps. Browsers report the scaled size, so a 1920 × 1080 laptop at 125% scaling shows
 * 1536 × 864 unless it is multiplied back by the pixel ratio. Browser zoom also changes
 * the pixel ratio, so values are exact only at 100% zoom.
 */
export function getScreenResolution(): {
    width: number;
    height: number;
    scaledWidth: number;
    scaledHeight: number;
    scalePercent: number;
} {
    const dpr = window.devicePixelRatio || 1;
    return {
        width: Math.round(window.screen.width * dpr),
        height: Math.round(window.screen.height * dpr),
        scaledWidth: window.screen.width,
        scaledHeight: window.screen.height,
        scalePercent: Math.round(dpr * 100),
    };
}

interface NetworkInformationLike {
    type?: string;
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
}

const CONNECTION_TYPES: Record<string, string> = {
    wifi: "Wi-Fi",
    ethernet: "Ethernet",
    cellular: "Mobile data",
    bluetooth: "Bluetooth",
    wimax: "WiMAX",
};

const QUALITY_CLASSES: Record<string, string> = {
    "4g": "Fast",
    "3g": "Moderate",
    "2g": "Slow",
    "slow-2g": "Very slow",
};

/**
 * Describes the Network Information API honestly. effectiveType is a speed class
 * ("4g" means fast), not the network technology, so a fibre line also reports "4g".
 * Chrome caps downlink at 10 Mbps and rounds it, so it cannot show faster speeds.
 */
export function describeConnectionEstimate(): { connectionType: string; connectionSpeed: string } {
    const conn = (typeof navigator !== "undefined"
        ? (navigator as Navigator & { connection?: NetworkInformationLike }).connection
        : undefined);
    if (!conn?.effectiveType) return { connectionType: "N/A", connectionSpeed: "N/A" };

    const quality = QUALITY_CLASSES[conn.effectiveType] ?? conn.effectiveType;
    const medium = conn.type ? CONNECTION_TYPES[conn.type] : undefined;
    const downlink = conn.downlink;
    const speed =
        typeof downlink === "number" && downlink > 0
            ? downlink >= 10
                ? "10+ Mbps (browser limit)"
                : `~${downlink} Mbps`
            : "N/A";
    return { connectionType: medium ? `${quality} · ${medium}` : quality, connectionSpeed: speed };
}
