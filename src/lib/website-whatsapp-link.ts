const clickKeys = ["gclid", "gbraid", "wbraid"] as const;
const campaignKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
const whatsappPhone = "6589898278";
const defaultMessage = "Hello LIMM Works, I would like to start an initial project review.";
const clickIdPattern = /^[A-Za-z0-9_-]{20,256}$/;
const safePath = /^\/[A-Za-z0-9/_-]{0,179}$/;
const ctaPattern = /^[A-Za-z0-9_-]{1,80}$/;

export function cleanClickAttribution(input: Record<string, string>) {
  const output: Record<string, string> = {};
  for (const key of clickKeys) {
    const value = input[key];
    if (value && clickIdPattern.test(value)) output[key] = value;
  }
  // Only trace Google click-ID traffic. Never guess a paid source from a click alone.
  if (!clickKeys.some((key) => key in output)) return null;
  for (const key of campaignKeys) {
    const value = input[key];
    if (value && value.length <= 256 && !/[\0\r\n]/.test(value)) output[key] = value;
  }
  if (input.landing_path && safePath.test(input.landing_path)) output.landing_path = input.landing_path;
  return output;
}

// Respect explicit opt-out commands already emitted by GTM/gtag; do not
// reinterpret a missing consent command as a positive consent signal.
export function hasMarketingOptOut(dataLayer: unknown[], gpc = false, dnt?: string | null) {
  if (gpc || dnt === "1") return true;
  const state: Record<string, unknown> = {};
  for (const entry of dataLayer) {
    if (!entry || typeof entry !== "object") continue;
    const args = entry as Record<number, unknown>;
    if (args[0] !== "consent" || (args[1] !== "default" && args[1] !== "update") ||
        !args[2] || typeof args[2] !== "object") continue;
    const values = args[2] as Record<string, unknown>;
    for (const key of ["ad_storage", "ad_user_data", "analytics_storage"]) {
      if (values[key] === "denied" || values[key] === "granted") state[key] = values[key];
    }
  }
  return Object.values(state).some(value => value === "denied");
}

export function propertyForPath(path: string, slug?: string) {
  const service = slug || path.split("/").filter(Boolean)[0] || "";
  if (service.startsWith("landed-")) return "Landed";
  if (service.startsWith("condo-")) return "Condo";
  if (service === "hip-kitchen-renovation" || service.startsWith("hdb-")) return "HDB";
  if (service.startsWith("commercial-")) return "Commercial";
  return "Unspecified";
}

export function whatsappDestination(message: string, ref?: string) {
  const text = message && message.length <= 800 && !message.includes("\0") ? message : defaultMessage;
  const destination = new URL("https://wa.me/" + whatsappPhone);
  destination.searchParams.set("text", text + (ref ? "\n\nProject reference: LIMM-WA-" + ref : ""));
  return destination.toString();
}

export function trackedWhatsappPath(href: string, attribution: Record<string, string>, pagePath: string, cta: string, slug?: string) {
  const paid = cleanClickAttribution(attribution);
  if (!paid) return null;
  let destination: URL;
  try { destination = new URL(href); } catch { return null; }
  if (destination.origin !== "https://wa.me" || destination.pathname !== "/" + whatsappPhone) return null;
  const message = destination.searchParams.get("text") || "";
  if (message.length > 800 || message.includes("\0")) return null;
  const query = new URLSearchParams(paid);
  query.set("message", message);
  query.set("page_path", safePath.test(pagePath) ? pagePath : "/");
  query.set("cta_id", ctaPattern.test(cta) ? cta : "website_whatsapp");
  query.set("property_selection", propertyForPath(pagePath, slug));
  return "/api/website-whatsapp?" + query.toString();
}
