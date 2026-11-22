const maxBytes = 8_192;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const properties = new Set(["Condo", "HDB", "Landed", "Commercial", "Other"]);
const attributionKeys = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "landing_path"];

function reply(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function clean(value: unknown, limit: number) {
  if (typeof value !== "string" || value.length > limit || value.includes("\0")) return "";
  return value.trim();
}

function normalizePhone(value: unknown) {
  const original = clean(value, 35);
  if (!/^\+?[0-9][0-9()\s-]*$/.test(original)) return "";
  const digits = original.replace(/\D/g, "");
  if (original.startsWith("+")) return /^[1-9][0-9]{7,14}$/.test(digits) ? digits : "";
  if (/^[3689][0-9]{7}$/.test(digits)) return "65" + digits;
  return /^65[3689][0-9]{7}$/.test(digits) ? digits : "";
}

function readEnquiry(input: unknown) {
  const values = record(input);
  const requestId = clean(values.requestId, 36);
  const name = clean(values.name, 80), phone = normalizePhone(values.contactNumber);
  const propertyType = clean(values.propertyType, 25), renovationType = clean(values.renovationType, 80);
  const scope = clean(values.scope, 1000), budget = clean(values.budget, 60), timeline = clean(values.timeline, 120);
  const address = clean(values.address, 150);
  if (!uuid.test(requestId) || values.website || !name || !phone || !properties.has(propertyType)
    || !renovationType || !scope || !budget || !timeline) return null;

  const supplied = record(values.attribution);
  const attribution: Record<string, string> = {};
  for (const key of attributionKeys) {
    const value = clean(supplied[key], key === "landing_path" ? 180 : 256);
    if (!value) continue;
    if (/^(gclid|gbraid|wbraid)$/.test(key) && !/^[A-Za-z0-9_-]{10,256}$/.test(value)) continue;
    if (key === "landing_path" && !/^\/[A-Za-z0-9/_-]*$/.test(value)) continue;
    attribution[key] = value;
  }
  return { requestId, enquiry: { name, phone, propertyType, renovationType, scope, budget, timeline, address, attribution } };
}

async function readJson(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const token = request.headers.get("x-limm-enquiry-token") ?? "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return reply({ error: "unauthorized" }, 401);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "expected_json" }, 415);
  }

  const input = readEnquiry(await readJson(request).catch(() => null));
  if (!input) return reply({ error: "invalid_enquiry" }, 400);
  const base = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!base || !serviceKey) return reply({ error: "enquiry_unavailable" }, 503);

  try {
    const hashed = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const keyHash = Array.from(new Uint8Array(hashed), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const result = await fetch(new URL("/rest/v1/rpc/save_website_project_enquiry", base), {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + serviceKey, "apikey": serviceKey, "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_key_hash: keyHash, p_request_id: input.requestId, p_enquiry: input.enquiry }),
      signal: AbortSignal.timeout(7_000),
      redirect: "error",
    });
    if (result.ok) {
      const outcome = record(await result.json());
      if (outcome.status === "created" || outcome.status === "existing" || outcome.status === "duplicate") {
        const created = outcome.status === "created";
        return reply({ saved: true, duplicate: !created, test: outcome.test === true }, created ? 201 : 200);
      }
      if (outcome.status === "unauthorized") return reply({ error: "unauthorized" }, 401);
      if (outcome.status === "rate_limited") return reply({ error: "try_again_later" }, 429);
      if (outcome.status === "contact_unavailable" || outcome.status === "invalid_enquiry") {
        return reply({ error: "invalid_enquiry" }, 400);
      }
    }
    console.error("website_enquiry_persistence_unconfirmed", { status: result.status });
  } catch {
    console.error("website_enquiry_persistence_unconfirmed");
  }
  return reply({ error: "enquiry_unavailable" }, 503);
});
