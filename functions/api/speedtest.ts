// Cloudflare Pages Function for /api/speedtest. It runs in the data centre closest to each visitor.
// Download data and pings are static files in public/speedtest, so only uploads need server code.

const NO_STORE_HEADERS = {
    "Cache-Control": "no-store, no-cache, must-revalidate, no-transform",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
};

const MAX_UPLOAD_BYTES = 1024 * 1024; // The test sends up to 512 KB per request

/** Stops other websites from using this endpoint, and its daily request limit, from their pages. */
function isCrossSite(request: Request): boolean {
    return request.headers.get("sec-fetch-site") === "cross-site";
}

export async function onRequestPost({ request }: { request: Request }): Promise<Response> {
    if (isCrossSite(request)) {
        return new Response("Forbidden", { status: 403, headers: NO_STORE_HEADERS });
    }

    let received = 0;
    try {
        const reader = request.body?.getReader();
        while (reader) {
            const { done, value } = await reader.read();
            if (done) break;
            received += value.byteLength;
            if (received > MAX_UPLOAD_BYTES) {
                await reader.cancel();
                return new Response("Payload too large", { status: 413, headers: NO_STORE_HEADERS });
            }
        }
    } catch {
        // The visitor stopped the test while this upload was still arriving
    }

    return Response.json({ received }, { headers: NO_STORE_HEADERS });
}
