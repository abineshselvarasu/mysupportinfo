export interface SharedReportData {
    browserName: string;
    browserVersion: string;
    osName: string;
    resolution: string;
    windowSize: string;
    pixelRatio: string;
    colorDepth: string;
    orientation?: string;
    touchSupport?: string;
    cpuCores: number | string;
    cpuArch?: string;
    ram: string;
    hdrSupport?: string;
    pointerType?: string;
    graphicsApis?: string;
    jsHeapMemory?: string;
    webglVendor: string;
    batteryLevel?: string;
    batteryCharging?: string;
    language: string;
    persistence: string;
    doNotTrack: string;
    globalPrivacyControl?: string;
    adBlocker?: string;
    ip: string;
    ipv6: string;
    ispName: string;
    location: string;
    countryCode?: string;
    vpnDetected?: boolean;
    vpnStatus?: string;
    scaledResolution?: string;
    latency?: string;
    connectionType?: string;
    connectionSpeed?: string;
    webrtcLeak?: string;
    privacyMasked?: boolean;
    userAgent?: string;
    timezone: string;
    timestamp: number;
}

const REQUIRED_TEXT_FIELDS = [
    "browserName", "browserVersion", "osName", "resolution", "windowSize", "pixelRatio", "colorDepth",
    "ram", "webglVendor", "language", "persistence", "doNotTrack", "ip", "ipv6", "ispName", "location", "timezone",
] as const;

export const MASKED_PLACEHOLDER = "[Masked for Privacy]";
export const MASKED_SHORT = "[Masked]";

/**
 * Returns true if a stored report field holds a privacy redaction placeholder.
 */
export function isMaskedValue(val?: string | null): boolean {
    return val === MASKED_PLACEHOLDER || val === MASKED_SHORT;
}

/**
 * Hides WebRTC results that contain a public IP address. Every export and share
 * path uses this whenever the visitor chose to leave their IP out.
 */
export function maskWebRtcResult(result: string): string {
    return result.startsWith("Public IP") ? MASKED_PLACEHOLDER : result;
}

/** Builds a share link. The report sits after "#", which browsers never send to a server. */
export function buildShareUrl(origin: string, encoded: string): string {
    return `${origin}/#report=${encoded}`;
}

/** Reads the encoded report from a URL. Older links used "?report=", so both forms work. */
export function getEncodedReport(url: { hash: string; search: string }): string | null {
    return (
        new URLSearchParams(url.hash.replace(/^#/, "")).get("report") ||
        new URLSearchParams(url.search).get("report")
    );
}

/**
 * Returns true when a decoded shared report was intentionally privacy-masked by the sender.
 */
export function isSharedReportMasked(data?: Partial<SharedReportData> | null): boolean {
    if (!data) return false;
    return Boolean(data.privacyMasked) || isMaskedValue(data.ip);
}

/**
 * Encodes a system stats object into a compact, URL-safe base64 string.
 */
export function encodeReport(
    stats: {
        browserName?: string;
        browserVersion?: string;
        osName?: string;
        resolution?: string;
        windowSize?: string;
        pixelRatio?: string;
        colorDepth?: string;
        orientation?: string;
        touchSupport?: string;
        cpuCores?: number | string;
        cpuArch?: string;
        ram?: string;
        hdrSupport?: string;
        pointerType?: string;
        graphicsApis?: string;
        jsHeapMemory?: string;
        webglVendor?: string;
        batteryLevel?: string;
        batteryCharging?: string;
        language?: string;
        persistence?: string;
        doNotTrack?: string;
        globalPrivacyControl?: string;
        adBlocker?: string;
        ip?: string;
        ipv6?: string;
        ispName?: string;
        city?: string;
        country?: string;
        countryCode?: string;
        vpnDetected?: boolean;
        vpnStatus?: string;
        scaledResolution?: string;
        latency?: string;
        connectionType?: string;
        connectionSpeed?: string;
        webrtcLeak?: string;
        userAgent?: string;
        timezone?: string;
    },
    maskSensitive: boolean = false
): string {
    const loc = [stats.city, stats.country].filter(Boolean).join(", ");
    const webrtcVal = stats.webrtcLeak || "Protected (Report)";

    const payload: SharedReportData = {
        browserName: stats.browserName || "Unknown Browser",
        browserVersion: stats.browserVersion || "",
        osName: stats.osName || "Unknown OS",
        resolution: stats.resolution || "Unknown",
        windowSize: stats.windowSize || "Unknown",
        pixelRatio: stats.pixelRatio || "1x",
        colorDepth: stats.colorDepth || "24-bit",
        orientation: stats.orientation || "Unknown",
        touchSupport: stats.touchSupport || "N/A",
        cpuCores: stats.cpuCores || "Unknown",
        cpuArch: stats.cpuArch || "Not exposed",
        ram: stats.ram || "Unknown",
        hdrSupport: stats.hdrSupport || "Unknown",
        pointerType: stats.pointerType || "Unknown",
        graphicsApis: stats.graphicsApis || "Unknown",
        jsHeapMemory: stats.jsHeapMemory || "Not exposed",
        webglVendor: stats.webglVendor || "Unknown",
        batteryLevel: stats.batteryLevel || "N/A",
        batteryCharging: stats.batteryCharging || "N/A",
        language: stats.language || "en",
        persistence: stats.persistence || "ENABLED",
        doNotTrack: stats.doNotTrack || "DISABLED",
        globalPrivacyControl: stats.globalPrivacyControl || "Not Set",
        adBlocker: stats.adBlocker || "Not Detected",
        ip: maskSensitive ? MASKED_PLACEHOLDER : stats.ip || "Unavailable",
        ipv6: maskSensitive ? MASKED_SHORT : stats.ipv6 || "Not Available",
        ispName: maskSensitive ? MASKED_PLACEHOLDER : stats.ispName || "Unknown ISP",
        location: maskSensitive ? MASKED_PLACEHOLDER : loc || "Unknown",
        countryCode: maskSensitive ? "" : stats.countryCode || "",
        vpnDetected: maskSensitive ? false : Boolean(stats.vpnDetected),
        vpnStatus: maskSensitive ? MASKED_PLACEHOLDER : stats.vpnStatus || "",
        scaledResolution: stats.scaledResolution || "",
        latency: stats.latency || "N/A",
        connectionType: stats.connectionType || "N/A",
        connectionSpeed: stats.connectionSpeed || "N/A",
        webrtcLeak: maskSensitive ? maskWebRtcResult(webrtcVal) : webrtcVal,
        privacyMasked: maskSensitive,
        userAgent: stats.userAgent || "Shared device snapshot",
        timezone: stats.timezone || "UTC",
        timestamp: Date.now(),
    };

    try {
        const json = JSON.stringify(payload);
        const bytes = new TextEncoder().encode(json);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch {
        return "";
    }
}

/**
 * Decodes a URL-safe base64 string back into a diagnostic report.
 */
export function decodeReport(encoded: string): SharedReportData | null {
    if (!encoded) return null;
    try {
        let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
        while (base64.length % 4) {
            base64 += "=";
        }
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        const json = new TextDecoder().decode(bytes);
        const parsed = JSON.parse(json);
        if (!parsed || typeof parsed !== "object" || !parsed.browserName) return null;

        // Links can be edited or cut short, so never trust field types
        const report: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(parsed)) {
            if (["string", "number", "boolean"].includes(typeof value)) report[key] = value;
        }
        for (const key of REQUIRED_TEXT_FIELDS) {
            if (typeof report[key] !== "string") report[key] = "Unknown";
        }
        if (typeof report.cpuCores === "undefined") report.cpuCores = "Unknown";
        if (typeof report.timestamp !== "number" || !Number.isFinite(new Date(report.timestamp).getTime())) {
            report.timestamp = Date.now();
        }
        for (const key of ["webrtcLeak", "latency", "countryCode", "vpnStatus", "scaledResolution"]) {
            if (key in report && typeof report[key] !== "string") delete report[key];
        }
        return report as unknown as SharedReportData;
    } catch {
        return null;
    }
}
