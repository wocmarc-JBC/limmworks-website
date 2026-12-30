export const hipKitchenPath = "/hip-kitchen-renovation";
export const hipKitchenMessage = [
  "Hello LIMM Works, I am planning a private kitchen renovation around my HDB HIP.",
  "Block / estate:",
  "HIP dates (if known):",
  "Kitchen scope:",
  "Estimated budget:",
  "I can share photos and the official HIP schedule for review.",
].join("\n");

export type HipKitchenFields = {
  name: string;
  contactNumber: string;
  address: string;
  timeline: string;
  scope: string;
  budget: string;
};

export function buildHipKitchenEnquiry(fields: HipKitchenFields) {
  return {
    name: fields.name.trim(),
    contactNumber: fields.contactNumber.trim(),
    propertyType: "HDB",
    renovationType: "Kitchen Renovation",
    address: fields.address.trim(),
    timeline: fields.timeline.trim() || "HIP schedule not confirmed",
    scope: "Private full-kitchen renovation around HDB HIP. " + (fields.scope.trim() || "Scope to be discussed."),
    budget: fields.budget.trim() || "Still budgeting",
  };
}
