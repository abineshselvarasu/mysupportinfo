// Edge runs this close to each visitor. A single fixed region would inflate ping for everyone far from it.
export const runtime = "edge";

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
 * Answers pings from pages opened before the test moved to static files. Download data and
 * pings now come from /speedtest/ in the public folder, served by the CDN; only uploads
 * need server code.
 */
export async function GET(request: Request) {
    const rejected = rejectCrossSite(request);
    if (rejected) return rejected;
    return new Response("ok", {
        status: 200,
        headers: { ...NO_STORE_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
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
