// Temporary paid placements. Change this single record to disable or renew the feature.
// Provisional cutoff: three months from the reported 24 Nov 2026 article update.
// Confirm the contractual end date with the publisher; do not renew automatically.
export const landedMediaFeature = {
  enabled: true,
  publisher: "Handyman Reviewed",
  title: "LIMM Works featured in a guide to landed house interior design in Singapore",
  url: "https://www.handymanreviewed.com/best-landed-house-interior-design-singapore/",
  expiresAt: "2027-02-24T00:00:00+08:00",
} as const;

export function isMediaFeatureActive(now = Date.now()) {
  const expiry = Date.parse(landedMediaFeature.expiresAt);
  return landedMediaFeature.enabled && Number.isFinite(expiry) && now < expiry;
}
