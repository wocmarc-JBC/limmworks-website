"use client";

import { MessageCircle, Send } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { getWhatsappHref } from "@/data/site";
import { trackEvent } from "@/lib/analytics";
import { buildHipKitchenEnquiry, hipKitchenMessage, type HipKitchenFields } from "@/lib/hip-kitchen-enquiry";
import { enquiryAttribution } from "@/lib/website-enquiry";

const initial: HipKitchenFields = { name: "", contactNumber: "", address: "", timeline: "", scope: "", budget: "" };
const inputClass = "min-h-12 w-full rounded-md border border-[var(--limm-line)] bg-white px-3.5 py-2.5 text-sm text-[var(--limm-ink)] outline-none focus:border-[var(--limm-brass)] focus:ring-1 focus:ring-[var(--limm-brass)]";
const labelClass = "grid gap-2 text-sm font-medium text-[var(--limm-ink)]";

export function HipKitchenForm() {
  const [fields, setFields] = useState(initial);
  const [phase, setPhase] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [notice, setNotice] = useState("");
  const requestId = useRef<string | null>(null);
  const submitting = useRef(false);
  const disabled = phase === "saving" || phase === "saved";

  function update(name: keyof HipKitchenFields, value: string) {
    setFields(current => ({ ...current, [name]: value }));
    requestId.current = null;
    if (phase === "error") { setPhase("idle"); setNotice(""); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || phase === "saved") return;
    submitting.current = true;
    requestId.current ??= crypto.randomUUID();
    const website = new FormData(event.currentTarget).get("website");
    setPhase("saving");
    setNotice("");
    try {
      const response = await fetch("/api/website-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...buildHipKitchenEnquiry(fields), requestId: requestId.current, attribution: enquiryAttribution(), website }),
      });
      const data = await response.json();
      if ((response.status === 201 || response.status === 200) && data?.saved === true) {
        setPhase("saved");
        setNotice("Enquiry received. Our team will review your kitchen scope and HIP timing.");
        if (response.status === 201 && data.duplicate === false && data.test === false) {
          trackEvent("generate_lead", { location: "contact_form", service_slug: "hip-kitchen-renovation", event_source: "website_enquiry" });
        }
      } else {
        setPhase("error");
        setNotice(response.status === 400 ? "Check your contact number and project details, then try again." : "We couldn’t confirm your enquiry was saved. Try again or continue on WhatsApp.");
      }
    } catch {
      setPhase("error");
      setNotice("We couldn’t confirm your enquiry was saved. Try again or continue on WhatsApp.");
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form id="project-review" method="post" action="/api/website-enquiry" onSubmit={submit} aria-busy={phase === "saving"} className="scroll-mt-28 rounded-xl border border-[var(--limm-line)] bg-[var(--limm-paper)] p-5 shadow-[var(--limm-shadow-soft)] md:p-8">
      <h2 className="text-2xl font-semibold text-[var(--limm-ink)]">Tell us about your kitchen</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--limm-muted)]">Not sure about timing or budget yet? Leave those details blank.</p>
      <fieldset disabled={disabled} className="mt-5 grid gap-4 sm:grid-cols-2 disabled:opacity-80">
        <label className={labelClass}>Name<input required name="name" maxLength={80} autoComplete="name" className={inputClass} value={fields.name} onChange={e => update("name", e.target.value)} /></label>
        <label className={labelClass}>Contact number<input required type="tel" name="contactNumber" maxLength={35} autoComplete="tel" className={inputClass} value={fields.contactNumber} onChange={e => update("contactNumber", e.target.value)} /></label>
        <label className={labelClass}>Block / estate<input name="address" maxLength={150} placeholder="e.g. Ang Mo Kio" className={inputClass} value={fields.address} onChange={e => update("address", e.target.value)} /></label>
        <label className={labelClass}>HIP date (if known)<input name="timeline" maxLength={120} placeholder="e.g. after Chinese New Year" className={inputClass} value={fields.timeline} onChange={e => update("timeline", e.target.value)} /></label>
        <label className={labelClass + " sm:col-span-2"}>Kitchen scope<textarea name="scope" maxLength={940} rows={3} placeholder="Cabinets, countertop, tiles, service yard, etc." className={inputClass} value={fields.scope} onChange={e => update("scope", e.target.value)} /></label>
        <label className={labelClass + " sm:col-span-2"}>Estimated budget<input name="budget" maxLength={60} placeholder="Enter a range or leave blank" className={inputClass} value={fields.budget} onChange={e => update("budget", e.target.value)} /></label>
        <input name="website" type="text" hidden tabIndex={-1} autoComplete="off" />
      </fieldset>
      <p className="mt-5 text-sm leading-6 text-[var(--limm-muted)]">By submitting, you agree that LIMM Works may contact you about this enquiry. <Link href="/privacy-policy" className="underline">Privacy policy</Link></p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button type="submit" disabled={disabled} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--limm-brass)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--limm-brass-dark)] disabled:opacity-80" data-analytics-event="start_project_review_click" data-analytics-location="hip_kitchen_form" data-analytics-service-slug="hip-kitchen-renovation"><Send size={18} aria-hidden="true" />{phase === "saving" ? "Saving enquiry…" : phase === "saved" ? "Enquiry received" : "Submit enquiry"}</button>
        {phase === "error" && <a href={getWhatsappHref(hipKitchenMessage)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[var(--limm-line)] px-5 py-3 text-sm font-semibold" data-analytics-event="whatsapp_click" data-analytics-location="hip_kitchen_form_fallback" data-analytics-service-slug="hip-kitchen-renovation"><MessageCircle size={18} aria-hidden="true" /> Continue on WhatsApp</a>}
      </div>
      <p role={phase === "error" ? "alert" : "status"} className="mt-3 text-sm font-medium text-[var(--limm-ink)]">{notice}</p>
    </form>
  );
}
