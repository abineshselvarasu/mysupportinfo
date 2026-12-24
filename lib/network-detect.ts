export interface NetworkDiagnostics {
    ip: string;
    ipv6: string;
    ispName: string;
    city: string;
    country: string;
    countryCode: string;
    /** True only when the network belongs to a known VPN or hosting provider. */
    vpnDetected: boolean;
    /** Plain-English verdict shown in the dashboard and in reports. */
    vpnStatus: string;
}

export const VPN_STATUS = {
    provider: "VPN or Datacenter Network",
    timezone: "Possible VPN (IP location and device clock disagree)",
    none: "No VPN Signs Found",
} as const;

export const IP_CACHE_KEY = "msi_ip_v5";
export const IP_CACHE_TTL = 5 * 60 * 1000;
const LOOKUP_TIMEOUT_MS = 3000;

/**
 * Names of VPN services and of hosting companies whose networks commercial VPNs rent.
 * Home and mobile providers almost never match. Matching is on the provider name.
 */
export const VPN_ASN_KEYWORDS = [
    "vpn",
    "mullvad",
    "nordvpn",
    "expressvpn",
    "surfshark",
    "cyberghost",
    "proton",
    "private internet access",
    "torguard",
    "ipvanish",
    "windscribe",
    "packethub",
    "tefincom",
    "m247",
    "datacamp",
    "cdn77",
    "leaseweb",
    "clouvider",
    "choopa",
    "vultr",
    "ovh",
    "digitalocean",
    "linode",
    "akamai",
    "hetzner",
    "contabo",
    "quadranet",
    "psychz",
    "amazon",
    "google cloud",
    "microsoft",
    "oracle",
    "cloudflare",
];

/**
 * Autonomous system numbers of the same kind of networks, for when the provider name
 * is generic. Sources: each operator's published ASN.
 */
export const VPN_HOSTING_ASNS = new Set([
    9009, // M247
    60068, // Datacamp / CDN77
    212238, // Datacamp
    136787, // TEFINCOM (NordVPN)
    147049, // PacketHub
    207137, // PacketHub
    16276, // OVH
    14061, // DigitalOcean
    63949, // Akamai Connected Cloud (Linode)
    24940, // Hetzner
    51167, // Contabo
    20473, // Vultr (Choopa)
    16509, // Amazon Web Services
    14618, // Amazon Web Services
    396982, // Google Cloud
    8075, // Microsoft
    31898, // Oracle Cloud
    13335, // Cloudflare (WARP)
    62240, // Clouvider
    28753, // Leaseweb
    60781, // Leaseweb
    30633, // Leaseweb
    8100, // QuadraNet
    40676, // Psychz
]);

/** Minutes ahead of UTC for a time zone right now, or null for an unknown zone. */
function utcOffsetMinutes(timeZone: string, at = new Date()): number | null {
    try {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone,
            hourCycle: "h23",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        }).formatToParts(at);
        const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
        const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
        return Math.round((asUtc - Math.floor(at.getTime() / 60000) * 60000) / 60000);
    } catch {
        return null;
    }
}

/**
 * Judges whether the visitor is likely on a VPN. A provider match is strong evidence.
 * A device clock set to a different time zone from the IP address's location is a
 * common sign of a VPN, but travellers and wrong clock settings cause it too, so it is
 * only reported as possible.
 */
export function assessVpn(ispName: string, asn: number | null, ipTimezone: string): Pick<NetworkDiagnostics, "vpnDetected" | "vpnStatus"> {
    const name = ispName.toLowerCase();
    if (VPN_ASN_KEYWORDS.some((k) => name.includes(k)) || (asn !== null && VPN_HOSTING_ASNS.has(asn))) {
        return { vpnDetected: true, vpnStatus: VPN_STATUS.provider };
    }
    if (ipTimezone && typeof Intl !== "undefined") {
        const ipOffset = utcOffsetMinutes(ipTimezone);
        const deviceOffset = utcOffsetMinutes(Intl.DateTimeFormat().resolvedOptions().timeZone);
        if (ipOffset !== null && deviceOffset !== null && ipOffset !== deviceOffset) {
            return { vpnDetected: false, vpnStatus: VPN_STATUS.timezone };
        }
    }
    return { vpnDetected: false, vpnStatus: VPN_STATUS.none };
}

function parseAsn(value: unknown): number | null {
    const n = Number.parseInt(String(value ?? "").replace(/^AS/i, ""), 10);
    return Number.isFinite(n) && n > 0 ? n : null;
}


async function fetchWithTimeout(url: string, timeoutMs = LOOKUP_TIMEOUT_MS): Promise<Response> {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: ctrl.signal });
        // Read the body inside the time limit too, so a stalled response cannot hang the page
        return new Response(await res.text(), { status: res.status });
    } finally {
        clearTimeout(tid);
    }
}

/**
 * Resolves public IPv4, dual-stack IPv6, ISP/ASN, approximate location, and VPN classification
 * using a short-lived sessionStorage cache and multi-provider fallback chain.
 */
export async function fetchNetworkDiagnostics(useCache = true): Promise<NetworkDiagnostics> {
    let ip = "Unavailable";
    let ipv6 = "Not Available";
    let ispName = "Unknown ISP";
    let city = "";
    let country = "";
    let countryCode = "";
    let asn: number | null = null;
    let ipTimezone = "";

    if (useCache && typeof window !== "undefined") {
        try {
            const raw = sessionStorage.getItem(IP_CACHE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Date.now() - parsed.ts < IP_CACHE_TTL) {
                    return {
                        ip: parsed.ip || ip,
                        ipv6: parsed.ipv6 || ipv6,
                        ispName: parsed.ispName || ispName,
                        city: parsed.city || "",
                        country: parsed.country || "",
                        countryCode: parsed.countryCode || "",
                        vpnDetected: Boolean(parsed.vpnDetected),
                        vpnStatus: parsed.vpnStatus || VPN_STATUS.none,
                    };
                }
            }
        } catch {
            // Ignore unreadable sessionStorage
        }
    }

    // Runs alongside the main lookup so a slow IPv6 check does not add to the wait
    const ipv6Lookup = fetchWithTimeout("https://api64.ipify.org?format=json")
        .then((res) => res.json())
        .then((data) => (typeof data.ip === "string" && data.ip.includes(":") ? (data.ip as string) : null))
        .catch(() => null); // IPv6 unsupported on this connection

    try {
        const res = await fetchWithTimeout("https://ipapi.co/json/");
        if (!res.ok) throw new Error("ipapi failed");
        const data = await res.json();
        if (data.error) throw new Error(data.reason || "ipapi error");
        ip = data.ip || "Unavailable";
        ispName = data.org || "Unknown ISP";
        city = data.city || "";
        country = data.country_name || "";
        countryCode = data.country_code || "";
        asn = parseAsn(data.asn);
        ipTimezone = data.timezone || "";
    } catch {
        try {
            const res = await fetchWithTimeout("https://ipwho.is/");
            const data = await res.json();
            if (!data.success) throw new Error("ipwho.is failed");
            ip = data.ip || "Unavailable";
            ispName = data.connection?.isp || data.connection?.org || "Unknown ISP";
            city = data.city || "";
            country = data.country || "";
            countryCode = data.country_code || "";
            asn = parseAsn(data.connection?.asn);
            ipTimezone = data.timezone?.id || "";
        } catch {
            try {
                const res = await fetchWithTimeout("https://api.ipify.org?format=json");
                ip = (await res.json()).ip || "Unavailable";
            } catch {
                ip = "Unavailable";
            }
        }
    }

    const { vpnDetected, vpnStatus } = ip === "Unavailable"
        ? { vpnDetected: false, vpnStatus: "Unknown (IP lookup failed)" }
        : assessVpn(ispName, asn, ipTimezone);

    const publicV6 = await ipv6Lookup;
    if (publicV6) ipv6 = publicV6;

    if (ip.includes(":")) {
        if (ipv6 === "Not Available") ipv6 = ip;
        try {
            const res4 = await fetchWithTimeout("https://api.ipify.org?format=json");
            const d4 = await res4.json();
            ip = d4.ip && !d4.ip.includes(":") ? d4.ip : "Not Available (IPv6-only)";
        } catch {
            ip = "Not Available (IPv6-only)";
        }
    }

    const result: NetworkDiagnostics = { ip, ipv6, ispName, city, country, countryCode, vpnDetected, vpnStatus };

    // Failed lookups are not cached, so a reload retries them
    if (useCache && ip !== "Unavailable" && typeof window !== "undefined") {
        try {
            sessionStorage.setItem(IP_CACHE_KEY, JSON.stringify({ ts: Date.now(), ...result }));
        } catch {
            // Ignore quota errors
        }
    }

    return result;
}

/** Expands an IPv6 address and returns its /64 network prefix. */
function ipv6Prefix(address: string): string {
    const [head, tail] = address.toLowerCase().split("%")[0].split("::");
    const start = head ? head.split(":") : [];
    const end = tail ? tail.split(":") : [];
    const groups =
        tail === undefined ? start : [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end];
    return groups.slice(0, 4).map((g) => parseInt(g || "0", 16).toString(16)).join(":");
}

/** True for LAN, link-local, loopback and carrier-NAT addresses. */
export function isPrivateAddress(address: string): boolean {
    if (address.includes(":")) return /^(::1$|f[cd]|fe[89ab])/i.test(address);
    return /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(address);
}

/** Two addresses match when equal, or for IPv6 when they share the same /64 network. */
function isSameNetwork(a: string, b: string): boolean {
    if (a.includes(":") !== b.includes(":")) return false;
    return a.includes(":") ? ipv6Prefix(a) === ipv6Prefix(b) : a === b;
}

/**
 * Collects the IP addresses WebRTC exposes through ICE candidates.
 * Returns null when WebRTC is unavailable. Browsers replace LAN addresses with
 * random ".local" names, which reveal nothing and are ignored.
 */
export async function collectWebRtcAddresses(timeoutMs = 3000): Promise<string[] | null> {
    if (typeof window === "undefined" || typeof RTCPeerConnection === "undefined") return null;

    let pc: RTCPeerConnection | null = null;
    try {
        const conn = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
        pc = conn;
        conn.createDataChannel("");
        const addresses = new Set<string>();

        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(resolve, timeoutMs);
            conn.onicecandidate = (e) => {
                if (!e.candidate) {
                    clearTimeout(timer);
                    resolve();
                    return;
                }
                // Candidate grammar (RFC 8839): the fifth field is the connection address
                const address = e.candidate.candidate.split(" ")[4];
                if (address && !address.endsWith(".local") && /[.:]/.test(address)) addresses.add(address);
            };
            conn.createOffer()
                .then((offer) => conn.setLocalDescription(offer))
                .catch((err) => {
                    clearTimeout(timer);
                    reject(err);
                });
        });

        return [...addresses];
    } catch {
        return null;
    } finally {
        pc?.close();
    }
}

/**
 * Compares WebRTC addresses with the public addresses websites already see.
 * Only an address that differs from those can reveal something a VPN was hiding.
 */
export function assessWebRtcLeak(
    addresses: string[] | null,
    network: Pick<NetworkDiagnostics, "ip" | "ipv6">
): string {
    if (addresses === null) return "Unsupported";
    if (addresses.length === 0) return "No Leak (Protected)";

    const publicAddresses = addresses.filter((a) => !isPrivateAddress(a));
    if (publicAddresses.length === 0) return `Local Candidate: ${addresses.join(", ")}`;

    const known = [network.ip, network.ipv6].filter((v) => /^[\da-f.:]+$/i.test(v) && /[.:]/.test(v));
    const comparable = publicAddresses.filter((a) => known.some((k) => k.includes(":") === a.includes(":")));
    const different = comparable.filter((a) => !known.some((k) => isSameNetwork(a, k)));

    if (different.length > 0) return `Public IP Exposed: ${different.join(", ")}`;
    if (comparable.length < publicAddresses.length) {
        const unknown = publicAddresses.filter((a) => !comparable.includes(a));
        return `Public IP Not Compared: ${unknown.join(", ")}`;
    }
    return "No Leak (Same as your public IP)";
}

/**
 * Idle round trip from the browser to the nearest edge server: the median of five
 * small requests after a warm-up. Uses the browser's own network timing where it can,
 * so time the page spends busy elsewhere is not counted.
 */
export async function measureIdleLatency(samples = 5, timeoutMs = 3000): Promise<number | null> {
    if (typeof window === "undefined") return null;
    // Requests made while the page is still loading wait behind its own files, which
    // inflated the result (up to 706 ms), so measure once loading has finished
    if (document.readyState !== "complete") {
        await new Promise<void>((resolve) => {
            window.addEventListener("load", () => resolve(), { once: true });
            setTimeout(resolve, 5000);
        });
    }
    await new Promise((r) => setTimeout(r, 300));
    const deadline = performance.now() + timeoutMs;
    const times: number[] = [];
    for (let i = 0; i <= samples && performance.now() < deadline; i++) {
        const url = new URL(`/favicon.svg?ping=${Date.now()}-${i}`, location.href).href;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), Math.max(1, deadline - performance.now()));
        try {
            const start = performance.now();
            await fetch(url, { method: "HEAD", cache: "no-store", signal: ctrl.signal });
            const stopwatch = performance.now() - start;
            let entry: PerformanceResourceTiming | undefined;
            for (let wait = 0; wait < 5 && !entry; wait++) {
                // The browser records timing just after the response finishes
                await new Promise((r) => setTimeout(r, 10));
                entry = performance.getEntriesByName(url).pop() as PerformanceResourceTiming | undefined;
            }
            const network = entry && entry.requestStart > 0 ? entry.responseStart - entry.requestStart : 0;
            // The first request may open a new connection, so it only warms up
            if (i > 0) times.push(network > 0 ? network : stopwatch);
        } catch {
            break;
        } finally {
            clearTimeout(timer);
        }
    }
    if (times.length === 0) return null;
    const sorted = times.sort((a, b) => a - b);
    return Math.max(1, Math.round(sorted[Math.floor(sorted.length / 2)]));
}
