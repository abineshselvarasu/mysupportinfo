// Edge runs this close to each visitor. A single fixed region would inflate ping for everyone far from it.
export const runtime = "edge";

const CHUNK_SIZE = 65536; // 64 KB per enqueue
const POOL_SIZE = 4 * 1024 * 1024;

/**
 * One block of random bytes per server instance, filled once (getRandomValues takes at
 * most 64 KB per call). Making fresh random data for every chunk cost CPU and slowed each
 * stream. Compression is switched off with Content-Encoding: identity, so reusing the
 * block is safe; random content also stops any proxy from shrinking it.
 */
const RANDOM_POOL = (() => {
    const pool = new Uint8Array(POOL_SIZE);
    for (let i = 0; i < POOL_SIZE; i += CHUNK_SIZE) crypto.getRandomValues(pool.subarray(i, i + CHUNK_SIZE));
    return pool;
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
    // Each response starts at a random point in the block, so parallel streams differ
    let offset = Math.floor(Math.random() * (POOL_SIZE / CHUNK_SIZE)) * CHUNK_SIZE;
    const stream = new ReadableStream<Uint8Array>({
        pull(controller) {
            if (sent >= totalBytes) {
                controller.close();
                return;
            }
            const size = Math.min(CHUNK_SIZE, totalBytes - sent);
            // A copy, because the stream may hand the buffer on and the pool must stay intact
            controller.enqueue(RANDOM_POOL.slice(offset, offset + size));
            sent += size;
            offset = (offset + CHUNK_SIZE) % POOL_SIZE;
        },
    });

    return new Response(stream, {
        status: 200,
        headers: {
            ...NO_STORE_HEADERS,
            "Content-Type": "application/octet-stream",
            // Already-encoded responses are passed through without compression
            "Content-Encoding": "identity",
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
