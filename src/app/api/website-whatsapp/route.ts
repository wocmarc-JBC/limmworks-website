import { randomBytes } from "node:crypto";
import { cleanClickAttribution, whatsappDestination } from "@/lib/website-whatsapp-link";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fallbackHeaders = {
  "Cache-Control": "no-store, private",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const data = Object.fromEntries(url.searchParams.entries());
  const redirectToWhatsapp = (ref?: string) => new Response(null, {
    status: 303, headers: { ...fallbackHeaders, Location: whatsappDestination(data.message, ref) },
  });
  // Preview/development must never create real attribution rows.
  if (process.env.VERCEL_ENV !== "production" || request.headers.get("sec-fetch-site") !== "same-origin") {
    return redirectToWhatsapp();
  }
  const attribution = cleanClickAttribution(data);
  const endpoint = process.env.LIMM_WEBSITE_ENQUIRY_URL;
  const token = process.env.LIMM_WEBSITE_ENQUIRY_TOKEN;
  const anonKey = process.env.LIMM_WEBSITE_ENQUIRY_ANON_KEY;
  if (!attribution || !endpoint || !token || !anonKey) return redirectToWhatsapp();
  try {
    const upstream = new URL(endpoint);
    if (upstream.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(upstream.hostname)
        || upstream.pathname !== "/functions/v1/cc-website-enquiry" || upstream.username || upstream.password
        || upstream.port || upstream.search || upstream.hash) return redirectToWhatsapp();
    upstream.pathname = "/functions/v1/cc-website-whatsapp-link";
    const ref = randomBytes(16).toString("hex");
    const response = await fetch(upstream, {
      method: "POST",
      headers: { Authorization: "Bearer " + anonKey, apikey: anonKey, "x-limm-enquiry-token": token, "Content-Type": "application/json" },
      body: JSON.stringify({ ref, attribution, page_path: data.page_path, cta_id: data.cta_id, property_selection: data.property_selection }),
      redirect: "error", cache: "no-store", signal: AbortSignal.timeout(1800),
    });
    if (response.status === 201) {
      const result = await response.json();
      if (result?.saved === true) return redirectToWhatsapp(ref);
    }
    console.warn("website_whatsapp_attribution_not_confirmed", { status: response.status });
  } catch {
    console.warn("website_whatsapp_attribution_not_confirmed");
  }
  // The customer must not lose the ability to contact LIMM due to analytics.
  return redirectToWhatsapp();
}
