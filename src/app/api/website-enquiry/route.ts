export const runtime = "nodejs";

const maxBytes = 8_192;
const productionOrigins = new Set(["https://www.limmworks.com", "https://limmworks.com"]);

function reply(data: Record<string, unknown>, status: number) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function allowedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  if (productionOrigins.has(origin)) return true;
  if (process.env.VERCEL_ENV === "preview") {
    return origin === new URL(request.url).origin
      || origin === "https://" + process.env.VERCEL_URL
      || origin === "https://" + process.env.VERCEL_BRANCH_URL;
  }
  return process.env.NODE_ENV === "development" && origin === new URL(request.url).origin;
}

async function readBody(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks).toString("utf8");
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (!allowedOrigin(request)) return reply({ error: "invalid_origin" }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "expected_json" }, 415);
  }
  const endpoint = process.env.LIMM_WEBSITE_ENQUIRY_URL;
  const token = process.env.LIMM_WEBSITE_ENQUIRY_TOKEN;
  const anonKey = process.env.LIMM_WEBSITE_ENQUIRY_ANON_KEY;
  if (!endpoint || !token || !anonKey) return reply({ error: "enquiry_unavailable" }, 503);

  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname)
      || url.pathname !== "/functions/v1/cc-website-enquiry" || url.username || url.password || url.port) {
      return reply({ error: "enquiry_unavailable" }, 503);
    }
    const body = await readBody(request);
    if (!body) return reply({ error: "invalid_enquiry" }, 400);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + anonKey,
        "apikey": anonKey,
        "x-limm-enquiry-token": token,
        "Content-Type": "application/json",
      },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(9_000),
    });
    if (response.status === 400 || response.status === 429) {
      return reply({ error: response.status === 429 ? "try_again_later" : "invalid_enquiry" }, response.status);
    }
    if (response.status === 201 || response.status === 200) {
      const result = await response.json();
      if (result?.saved === true && result.duplicate === (response.status === 200)
        && typeof result.test === "boolean") {
        return reply({ saved: true, duplicate: result.duplicate, test: result.test }, response.status);
      }
    }
    console.error("website_enquiry_relay_unconfirmed", { status: response.status });
  } catch {
    console.error("website_enquiry_relay_unconfirmed");
  }
  return reply({ error: "enquiry_unavailable" }, 503);
}
