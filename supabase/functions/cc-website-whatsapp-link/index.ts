const maxBytes = 8192;
const properties = new Set(["HDB", "Condo", "Landed", "Commercial", "Unspecified"]);
const clickKeys = ["gclid", "gbraid", "wbraid"] as const;
const campaignKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "landing_path"] as const;
const clickPattern = /^[A-Za-z0-9_-]{20,256}$/;
const safePath = /^\/[A-Za-z0-9/_-]{0,179}$/;
const ctaPattern = /^[A-Za-z0-9_-]{1,80}$/;

function reply(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: {"Cache-Control": "no-store, private"} });
}

async function read(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let n = 0, body = "";
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return JSON.parse(body + decoder.decode()) as unknown;
      n += value.byteLength;
      if (n > maxBytes) { await reader.cancel(); return null; }
      body += decoder.decode(value, {stream:true});
    }
  } finally { reader.releaseLock(); }
}

function record(x: unknown): Record<string, unknown> {
  return x && typeof x === "object" && !Array.isArray(x) ? x as Record<string, unknown> : {};
}

async function digest(v: string) {
  const value = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)));
  return Array.from(value, b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async request => {
  if (request.method !== "POST") return reply({error:"method_not_allowed"},405);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply({error:"expected_json"},415);
  const key = request.headers.get("x-limm-enquiry-token") || "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(key)) return reply({error:"unauthorized"},401);
  const data = record(await read(request).catch(() => null));
  const ref = data.ref;
  if (typeof ref !== "string" || !/^[a-f0-9]{32}$/.test(ref) ||
      typeof data.page_path !== "string" || !safePath.test(data.page_path) ||
      typeof data.cta_id !== "string" || !ctaPattern.test(data.cta_id) ||
      typeof data.property_selection !== "string" || !properties.has(data.property_selection)) return reply({error:"invalid"},400);
  const input = record(data.attribution), attribution: Record<string,string> = {};
  for (const key of clickKeys) {
    const value = input[key];
    if (typeof value === "string" && clickPattern.test(value)) attribution[key] = value;
  }
  if (!clickKeys.some(key => key in attribution)) return reply({error:"invalid"},400);
  for (const key of campaignKeys) {
    const value = input[key];
    if (typeof value === "string" && value.length <= 256 && !/[\0\r\n]/.test(value)
        && (key !== "landing_path" || safePath.test(value))) attribution[key] = value;
  }
  const base = Deno.env.get("SUPABASE_URL"), serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!base || !serviceKey) return reply({error:"unavailable"},503);
  try {
    const result = await fetch(new URL("/rest/v1/rpc/capture_website_whatsapp_ref", base), {
      method:"POST",
      headers: {Authorization:"Bearer "+serviceKey, apikey:serviceKey, "Content-Type":"application/json"},
      body: JSON.stringify({p_key_hash:await digest(key), p_token_hash:await digest(ref), p_attribution:attribution,
        p_page_path:data.page_path, p_cta_id:data.cta_id, p_property_selection:data.property_selection}),
      signal:AbortSignal.timeout(1400), redirect:"error",
    });
    if (result.ok) {
      const outcome = await result.json();
      if (outcome === "saved") return reply({saved:true},201);
      if (outcome === "rate_limited") return reply({error:"try_again_later"},429);
      if (outcome === "unauthorized") return reply({error:"unauthorized"},401);
    }
  } catch { /* fallback at website */ }
  return reply({error:"unavailable"},503);
});
