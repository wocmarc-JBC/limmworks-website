"use client";

import { Check, Clipboard, MessageCircle, Send } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { getWhatsappHref } from "@/data/site";
import { trackEvent } from "@/lib/analytics";
import { enquiryAttribution, getProjectDefaults } from "@/lib/website-enquiry";

type FormState = {
  name: string;
  contactNumber: string;
  propertyType: string;
  address: string;
  renovationType: string;
  budget: string;
  timeline: string;
  scope: string;
};

const initialState: FormState = {
  name: "",
  contactNumber: "",
  propertyType: "",
  address: "",
  renovationType: "",
  budget: "",
  timeline: "",
  scope: "",
};

const fieldClass =
  "min-h-12 w-full rounded-md border border-[var(--limm-line)] bg-white px-3.5 py-2.5 text-sm text-[var(--limm-ink)] outline-none transition focus:border-[var(--limm-brass)]";

const budgetOptions = [
  "Below $50K",
  "$50K-$100K",
  "$100K-$200K",
  "$200K-$400K",
  "Above $400K",
  "Still budgeting",
];

function buildMessage(values: FormState) {
  const details = [
    ["Name", values.name],
    ["Contact Number", values.contactNumber],
    ["Property Type", values.propertyType],
    ["Property Address / Estate Area", values.address],
    ["Renovation Type", values.renovationType],
    ["Estimated Budget", values.budget],
    ["Preferred Timeline", values.timeline],
    ["Rough Scope", values.scope],
  ].filter(([, value]) => value.trim()).map(([label, value]) => `${label}: ${value.trim()}`);

  return [
    "Hello LIMM Works, I would like to start an initial project review.",
    "",
    ...details,
    "",
    "I can send the floor plan and site photos separately for review.",
  ].join("\n");
}

export function ContactForm({ project }: { project?: string }) {
  const projectDefaults = getProjectDefaults(project);
  const [values, setValues] = useState<FormState>(() => ({ ...initialState, ...projectDefaults }));
  const [phase, setPhase] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const requestId = useRef<string | null>(null);
  const saving = phase === "saving";
  const saved = phase === "saved";

  function updateValue(name: keyof FormState, value: string) {
    setValues((current) => {
      const updated = { ...current, [name]: value };
      if (name === "propertyType" && value !== current.propertyType
        && projectDefaults?.propertyType === current.propertyType
        && projectDefaults.renovationType === current.renovationType) {
        updated.renovationType = "";
      }
      return updated;
    });
    requestId.current = null;
    setCopied(false);
    if (phase === "error") {
      setNotice("");
      setPhase("idle");
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || saved) return;

    const website = new FormData(event.currentTarget).get("website");
    requestId.current ??= crypto.randomUUID();
    setPhase("saving");
    setNotice("");

    let countLead = false;
    try {
      const response = await fetch("/api/website-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, requestId: requestId.current, attribution: enquiryAttribution(), website }),
      });
      const data = await response.json();
      if ((response.status === 201 || response.status === 200) && data?.saved === true) {
        countLead = response.status === 201 && data.duplicate === false && data.test === false;
        setPhase("saved");
        setNotice("Enquiry received. Our team will review your project details and get in touch.");
      } else {
        setPhase("error");
        setNotice(response.status === 400
          ? "Check your contact number and required project details, then try again."
          : "We couldn’t confirm your enquiry was saved. Try again or continue on WhatsApp.");
      }
    } catch {
      setPhase("error");
      setNotice("We couldn’t confirm your enquiry was saved. Try again or continue on WhatsApp.");
    }
    if (countLead) trackEvent("generate_lead", { location: "contact_form", event_source: "website_enquiry" });
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(buildMessage(values));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <form
      className="scroll-mt-28 rounded-lg border border-[var(--limm-line)] bg-[var(--limm-paper)] p-5 shadow-[var(--limm-shadow-soft)] md:scroll-mt-32 md:p-8"
      id="project-review"
      onSubmit={onSubmit}
      method="post"
      action="/api/website-enquiry"
      aria-busy={saving}
    >
      <div className="mb-6 border-b border-[var(--limm-line)] pb-6">
        <p className="text-sm font-semibold text-[var(--limm-clay)]">
          Initial project review form
        </p>
        <h2 className="mt-2 text-2xl font-semibold leading-tight text-[var(--limm-ink)]">
          Tell us about your renovation project.
        </h2>
        <p className="mt-3 text-sm leading-6 text-[var(--limm-muted)]">
          Leave your contact details and we’ll get in touch about your renovation.
        </p>
      </div>
      <fieldset disabled={saving || saved} className="grid gap-4 disabled:opacity-80 md:grid-cols-2 md:gap-5">
        <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)]">
          Name
          <input
            className={fieldClass}
            name="name"
            autoComplete="name"
            maxLength={80}
            required
            onChange={(event) => updateValue("name", event.target.value)}
            value={values.name}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)]">
          Contact Number
          <input
            className={fieldClass}
            name="contactNumber"
            type="tel"
            autoComplete="tel"
            maxLength={35}
            required
            onChange={(event) => updateValue("contactNumber", event.target.value)}
            value={values.contactNumber}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)]">
          Property Type
          <select
            className={fieldClass}
            name="propertyType"
            required
            onChange={(event) => updateValue("propertyType", event.target.value)}
            value={values.propertyType}
          >
            <option value="">Select property type</option>
            <option>Condo</option>
            <option>HDB</option>
            <option>Landed</option>
            <option>Commercial</option>
            <option>Other</option>
          </select>
        </label>
        <details className="rounded-md border border-[var(--limm-line)] md:col-span-2">
          <summary className="min-h-11 cursor-pointer px-3.5 py-3 text-sm font-medium text-[var(--limm-ink)]">
            Add project details (optional)
          </summary>
          <div className="grid gap-4 border-t border-[var(--limm-line)] p-3.5 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)]">
              Renovation Type
              <select
                className={fieldClass}
                name="renovationType"
                onChange={(event) => updateValue("renovationType", event.target.value)}
                value={values.renovationType}
              >
                <option value="">Select renovation type</option>
                <option>Landed Renovation</option>
                <option>Landed A&A Works</option>
                <option>Condo Renovation</option>
                <option>HDB Renovation</option>
                <option>Commercial Renovation</option>
                <option>Kitchen Renovation</option>
                <option>Bathroom Renovation</option>
                <option>Carpentry & Storage</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)]">
              Property Address / Estate Area
              <input
                className={fieldClass}
                name="address"
                maxLength={150}
                onChange={(event) => updateValue("address", event.target.value)}
                value={values.address}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)]">
              Estimated Budget
              <select
                className={fieldClass}
                name="budget"
                onChange={(event) => updateValue("budget", event.target.value)}
                value={values.budget}
              >
                <option value="">Select budget range</option>
                {budgetOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)]">
              Preferred Timeline
              <input
                className={fieldClass}
                name="timeline"
                maxLength={120}
                placeholder="E.g. after key collection in January"
                onChange={(event) => updateValue("timeline", event.target.value)}
                value={values.timeline}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-[var(--limm-ink)] md:col-span-2">
              Rough Scope
              <textarea
                className={`${fieldClass} min-h-32 resize-y`}
                name="scope"
                maxLength={1000}
                onChange={(event) => updateValue("scope", event.target.value)}
                value={values.scope}
              />
            </label>
          </div>
        </details>
        <input name="website" type="text" hidden tabIndex={-1} autoComplete="off" />
      </fieldset>
      <p className="mt-5 text-sm leading-6 text-[var(--limm-muted)]">
        By submitting, you agree that LIMM Works may contact you about this enquiry.{" "}
        <Link className="underline" href="/privacy-policy">Privacy policy</Link>
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--limm-brass)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--limm-clay)]"
          data-analytics-event="start_project_review_click"
          data-analytics-label="Start Project Review"
          data-analytics-location="contact_form"
          type="submit"
          disabled={saving || saved}
        >
          <Send aria-hidden="true" size={18} />
          {saving ? "Saving enquiry…" : saved ? "Enquiry received" : "Submit enquiry"}
        </button>
        {(saved || phase === "error") && (
          <>
            <button
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[var(--limm-line)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--limm-ink)] transition hover:border-[var(--limm-brass)]"
              onClick={copyMessage}
              type="button"
            >
              {copied ? <Check aria-hidden="true" size={18} /> : <Clipboard aria-hidden="true" size={18} />}
              {copied ? "Copied" : "Copy project details"}
            </button>
            <a
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--limm-ink)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--limm-olive)]"
              data-analytics-event="contact_form_whatsapp_click"
              data-analytics-label="Continue on WhatsApp"
              data-analytics-location="contact_form"
              href={getWhatsappHref(saved ? "Hello LIMM Works, I submitted a website enquiry and can share my floor plan and site photos here." : undefined)}
            >
              <MessageCircle aria-hidden="true" size={18} />
              Continue on WhatsApp
            </a>
          </>
        )}
      </div>
      <p role={phase === "error" ? "alert" : "status"} className="mt-4 text-sm font-medium text-[var(--limm-ink)]">
        {notice}
      </p>
    </form>
  );
}
