// Edge runs this close to each visitor. A single fixed region would inflate ping for everyone far from it.
export const runtime = "edge";

const CHUNK_SIZE = 65536; // 64 KB
const RANDOM_CHUNK = (() => {
    const buf = new Uint8Array(CHUNK_SIZE);
    let seed = 0x5f3759df;
    for (let i = 0; i < buf.length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        buf[i] = (seed >>> 24) & 0xff;
    }
    return buf;
})();

const NO_STORE_HEADERS = {
    "Cache-Control": "no-store, no-cache, must-revalidate, no-transform",
};

const MAX_UPLOAD_BYTES = 1024 * 1024; // The test sends 512 KB per request

/** Stops other websites from using this endpoint, and its bandwidth, from their pages. */
function rejectCrossSite(request: Request): Response | null {
    return request.headers.get("sec-fetch-site") === "cross-site"
        ? new Response("Forbidden", { status: 403, headers: NO_STORE_HEADERS })
        : null;
}

/**
 * First-party diagnostic endpoint used by BufferbloatEngine for live
 * RTT ping probes and uncached download/upload throughput saturation.
 */
export async function GET(request: Request) {
    const rejected = rejectCrossSite(request);
    if (rejected) return rejected;

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "ping";

    if (mode === "ping") {
        return new Response("ok", {
            status: 200,
            headers: {
                ...NO_STORE_HEADERS,
                "Content-Type": "text/plain; charset=utf-8",
            },
        });
    }

    const requested = Number.parseInt(searchParams.get("size") || "", 10);
    const totalBytes = Number.isFinite(requested)
        ? Math.min(Math.max(requested, CHUNK_SIZE), 4 * 1024 * 1024)
        : 1024 * 1024;

    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
        pull(controller) {
            if (sent >= totalBytes) {
                controller.close();
                return;
            }
            const remaining = totalBytes - sent;
            const slice = remaining >= CHUNK_SIZE ? RANDOM_CHUNK : RANDOM_CHUNK.subarray(0, remaining);
            sent += slice.byteLength;
            controller.enqueue(slice);
        },
    });

    return new Response(stream, {
        status: 200,
        headers: {
            ...NO_STORE_HEADERS,
            "Content-Type": "application/octet-stream",
            "Content-Length": String(totalBytes),
        },
    });
}

export async function POST(request: Request) {
    // Read the whole body before refusing anything. On Vercel Edge, replying while an upload
    // is still arriving can crash this request and the next one. Vercel caps the body size.
    let received = 0;
    try {
        const reader = request.body?.getReader();
        if (reader) {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                received += value?.byteLength ?? 0;
            }
        }
    } catch {
        // Request cancelled cleanly by client timeout/abort
    }

    const rejected = rejectCrossSite(request);
    if (rejected) return rejected;
    if (received > MAX_UPLOAD_BYTES) {
        return new Response("Payload too large", { status: 413, headers: NO_STORE_HEADERS });
    }

    return Response.json(
        { received },
        {
            status: 200,
            headers: NO_STORE_HEADERS,
        }
    );
}
