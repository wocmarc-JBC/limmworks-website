const campaignKeys = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const storageKey = "limm-website-enquiry-attribution";

const projectDefaults: Record<string, { propertyType: string; renovationType: string }> = {
  "condo-renovation": { propertyType: "Condo", renovationType: "Condo Renovation" },
  "hdb-renovation": { propertyType: "HDB", renovationType: "HDB Renovation" },
  "landed-renovation": { propertyType: "Landed", renovationType: "Landed Renovation" },
  "landed-aa-works": { propertyType: "Landed", renovationType: "Landed A&A Works" },
  "commercial-renovation": { propertyType: "Commercial", renovationType: "Commercial Renovation" },
  "kitchen-renovation": { propertyType: "", renovationType: "Kitchen Renovation" },
  "bathroom-renovation": { propertyType: "", renovationType: "Bathroom Renovation" },
  "carpentry-storage": { propertyType: "", renovationType: "Carpentry & Storage" },
};

export function getProjectDefaults(project?: string) {
  return project && Object.hasOwn(projectDefaults, project) ? projectDefaults[project] : undefined;
}

export function projectReviewHref(project: string) {
  const query = getProjectDefaults(project) ? "?project=" + encodeURIComponent(project) : "";
  return "/contact" + query + "#project-review";
}

export function enquiryAttribution(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const query = new URLSearchParams(window.location.search);
  const campaign: Record<string, string> = Object.fromEntries(campaignKeys.flatMap((key) => {
    const value = query.get(key)?.trim();
    return value && value.length <= 256 ? [[key, value]] : [];
  }));
  // Preserve explicit campaign tags. Classify only this known publisher when
  // visitors arrive via its untagged backlink; never store the full referrer URL.
  if (Object.keys(campaign).length === 0 && document.referrer) {
    try {
      const hostname = new URL(document.referrer).hostname.toLowerCase();
      if (hostname === "handymanreviewed.com" || hostname === "www.handymanreviewed.com") {
        campaign.utm_source = "handymanreviewed";
        campaign.utm_medium = "referral";
      }
    } catch {
      // Invalid or restricted referrer: retain the existing attribution behavior.
    }
  }
  if (Object.keys(campaign).length > 0) {
    campaign.landing_path = window.location.pathname;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(campaign));
    } catch {
      // Attribution storage can be unavailable in a restricted browser.
    }
    return campaign;
  }
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey) || "{}");
    return Object.fromEntries([...campaignKeys, "landing_path"].flatMap((key) => {
      const value = stored?.[key];
      return typeof value === "string" && value.length <= 256 ? [[key, value]] : [];
    }));
  } catch {
    return {};
  }
}
