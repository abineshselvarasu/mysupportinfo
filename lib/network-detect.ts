export interface NetworkDiagnostics {
    ip: string;
    ipv6: string;
    ispName: string;
    city: string;
    country: string;
    countryCode: string;
    vpnDetected: boolean;
}

export const IP_CACHE_KEY = "msi_ip_v4";
export const IP_CACHE_TTL = 5 * 60 * 1000;
const LOOKUP_TIMEOUT_MS = 3000;

export const VPN_ASN_KEYWORDS = [
    "vpn",
    "mullvad",
    "nordvpn",
    "expressvpn",
    "surfshark",
    "cyberghost",
    "protonvpn",
    "torguard",
    "ipvanish",
    "windscribe",
    "ovh",
    "digitalocean",
    "linode",
    "hetzner",
    "cloudflare",
];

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
    let vpnDetected = false;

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
        } catch {
            try {
                const res = await fetchWithTimeout("https://api.ipify.org?format=json");
                ip = (await res.json()).ip || "Unavailable";
            } catch {
                ip = "Unavailable";
            }
        }
    }

    vpnDetected = VPN_ASN_KEYWORDS.some((k) => ispName.toLowerCase().includes(k));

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

    const result: NetworkDiagnostics = { ip, ipv6, ispName, city, country, countryCode, vpnDetected };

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
