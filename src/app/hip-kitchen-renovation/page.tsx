import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, ClipboardList, Hammer, MessageCircle, Ruler, ShieldCheck } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { HipKitchenForm } from "@/components/hip-kitchen-form";
import { JsonLd } from "@/components/json-ld";
import { projectImages } from "@/data/assets";
import { getWhatsappHref } from "@/data/site";
import { hipKitchenMessage, hipKitchenPath } from "@/lib/hip-kitchen-enquiry";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { buildMetadata } from "@/lib/seo";

const title = "HDB HIP Kitchen Renovation Singapore";
const description = "Planning a private kitchen renovation around your HDB Home Improvement Programme? Review kitchen scope, site conditions and HIP dates with LIMM Works before committing.";
const officialHip = "https://www.hdb.gov.sg/managing-my-home/upgrading-and-redevelopment/home-improvement-programme-hip";
const whatsapp = getWhatsappHref(hipKitchenMessage);
export const metadata: Metadata = buildMetadata({ title, description, path: hipKitchenPath, image: projectImages.hdb });

const scopes = [
  { icon: Hammer, title: "Hacking & preparation", description: "Review what needs removal, including existing cabinets, tiles or affected service-yard finishes." },
  { icon: Ruler, title: "Kitchen layout & finishes", description: "Plan cabinet storage, countertops, wall and floor finishes, and practical clearances." },
  { icon: ClipboardList, title: "Services & coordination", description: "Assess plumbing and electrical needs, required permissions, and any interfaces with HIP works." },
];

const steps = [
  { title: "Share your block and HIP notice", description: "Send the block or estate, official schedule if available, floor plan and photos." },
  { title: "Review scope and site conditions", description: "Discuss what to retain, remove or replace, and clarify which works are private." },
  { title: "Agree a practical sequence", description: "We review timing against the confirmed HIP schedule, applicable requirements and site conditions before proposing dates and quotation." },
];

const faqs = [
  { q: "Is a full kitchen renovation included in HIP?", a: "HIP covers the prescribed upgrading work under HDB’s programme. A private full-kitchen renovation, including new cabinets or a redesigned layout, is a separate project and quotation." },
  { q: "Should kitchen hacking happen before or after HIP?", a: "It depends on the actual HIP work scope, notice, access and your flat’s site conditions. Share the official schedule so we can review the interfaces before proposing a sequence." },
  { q: "Can I renovate just my kitchen?", a: "Yes, tell us which kitchen finishes, fixtures and services you want to retain or replace. The scope must be reviewed against the flat’s condition and applicable HDB requirements." },
  { q: "How much does a kitchen renovation cost?", a: "Costs depend on size, existing condition, demolition, cabinet and countertop specifications, finishes, services and access. We review the details before quoting, rather than advertise a fixed price." },
];

function WhatsappButton({ location }: { location: string }) {
  return <ButtonLink href={whatsapp} variant="dark" trackingEvent="whatsapp_click" trackingLocation={location} trackingServiceSlug="hip-kitchen-renovation" trackingLabel="WhatsApp kitchen enquiry" icon={<MessageCircle aria-hidden="true" size={19} />}>Discuss on WhatsApp</ButtonLink>;
}

export default function HipKitchenRenovationPage() {
  return (
    <>
      <JsonLd data={webPageSchema(title, description, hipKitchenPath)} />
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Kitchen renovation", path: "/kitchen-renovation" }, { name: "HIP kitchen renovation", path: hipKitchenPath }])} />
      <section className="bg-[var(--limm-cream)] px-4 py-9 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-9 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.19em] text-[var(--limm-clay)]">HDB homeowners · Singapore</p>
            <h1 className="max-w-2xl text-balance text-4xl font-semibold leading-tight text-[var(--limm-ink)] sm:text-5xl lg:text-[3.5rem]">Planning a new kitchen around your HDB HIP?</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-[var(--limm-muted)]">If your flat is due for the Home Improvement Programme, it may be a good time to review a private kitchen renovation. Plan your layout, scope and timing with LIMM Works before you commit.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <WhatsappButton location="hip_kitchen_hero" />
              <ButtonLink href="#project-review" variant="secondary" trackingEvent="start_project_review_click" trackingLocation="hip_kitchen_hero" trackingServiceSlug="hip-kitchen-renovation" icon={<ArrowRight size={18} aria-hidden="true" />}>Submit project details</ButtonLink>
            </div>
            <p className="mt-5 max-w-xl text-sm leading-6 text-[var(--limm-muted)]">Private renovation contractor. Not an HDB-appointed HIP contractor or affiliated with HDB. Kitchen renovation is separate from official HIP works.</p>
          </div>
          <figure className="overflow-hidden rounded-2xl border border-[var(--limm-line)] bg-[var(--limm-paper)] shadow-[var(--limm-shadow-soft)]">
            <div className="relative aspect-[4/3] overflow-hidden"><Image src={projectImages.hdb} alt="HDB kitchen with green cabinets and a coordinated countertop" fill priority sizes="(min-width: 1024px) 48vw, 100vw" className="object-cover" /></div>
            <figcaption className="px-4 py-3 text-xs text-[var(--limm-muted)]">Kitchen project from the LIMM Works portfolio.</figcaption>
          </figure>
        </div>
      </section>
      <section className="border-y border-[var(--limm-line)] bg-white px-4 py-7 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-5 md:grid-cols-3">
          {[{ icon: ShieldCheck, title: "Separate from official HIP", detail: "Private scope and quotation" }, { icon: CalendarDays, title: "Schedule-aware planning", detail: "Based on confirmed dates" }, { icon: CheckCircle2, title: "Clear project review", detail: "Scope, site conditions and budget" }].map(({ icon: Icon, title, detail }) => <div key={title} className="flex items-start gap-3"><Icon size={24} className="mt-1 shrink-0 text-[var(--limm-brass)]" aria-hidden="true" /><div><p className="font-semibold text-[var(--limm-ink)]">{title}</p><p className="text-sm text-[var(--limm-muted)]">{detail}</p></div></div>)}
        </div>
      </section>
      <section className="px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[0.17em] text-[var(--limm-clay)]">Private renovation scope</p><h2 className="mt-3 text-3xl font-semibold text-[var(--limm-ink)] sm:text-4xl">Make the kitchen work for your everyday life.</h2><p className="mt-4 text-base leading-7 text-[var(--limm-muted)]">We review your kitchen as a whole, not just the parts affected by the official upgrading programme.</p></div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">{scopes.map(({ icon: Icon, title, description }) => <article key={title} className="rounded-xl border border-[var(--limm-line)] bg-[var(--limm-paper)] p-6"><Icon aria-hidden="true" size={28} className="text-[var(--limm-brass)]" /><h3 className="mt-4 text-lg font-semibold text-[var(--limm-ink)]">{title}</h3><p className="mt-2 text-sm leading-6 text-[var(--limm-muted)]">{description}</p></article>)}</div>
          <p className="mt-6 text-sm text-[var(--limm-muted)]">Explore our broader <Link href="/kitchen-renovation" className="underline">kitchen renovation services</Link> or <Link href="/hdb-renovation" className="underline">HDB renovation services</Link>.</p>
        </div>
      </section>
      <section className="bg-[var(--limm-cream)] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-9 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[var(--limm-clay)]">Start with the facts</p><h2 className="mt-3 text-3xl font-semibold text-[var(--limm-ink)]">Plan around your actual HIP schedule.</h2>
            <ol className="mt-7 grid gap-5">{steps.map((step, i) => <li key={step.title} className="flex gap-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--limm-ink)] text-sm font-semibold text-white">{i + 1}</span><div><h3 className="font-semibold text-[var(--limm-ink)]">{step.title}</h3><p className="mt-1 text-sm leading-6 text-[var(--limm-muted)]">{step.description}</p></div></li>)}</ol>
            <p className="mt-6 text-sm leading-6 text-[var(--limm-muted)]">For the official HIP scope, subsidy and precinct details, refer to <a className="underline" href={officialHip} target="_blank" rel="noreferrer">HDB’s HIP information</a>. Please confirm your own block’s schedule with the HIP project team.</p>
            <div className="mt-7"><WhatsappButton location="hip_kitchen_review" /></div>
          </div>
          <HipKitchenForm />
        </div>
      </section>
      <section className="px-4 py-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-4xl"><h2 className="text-3xl font-semibold text-[var(--limm-ink)]">Common questions</h2><div className="mt-6 divide-y divide-[var(--limm-line)] border-y border-[var(--limm-line)]">{faqs.map(({ q, a }) => <details key={q} className="py-4"><summary className="cursor-pointer font-semibold text-[var(--limm-ink)]">{q}</summary><p className="mt-3 text-sm leading-7 text-[var(--limm-muted)]">{a}</p></details>)}</div><div className="mt-8"><WhatsappButton location="hip_kitchen_faq" /></div></div></section>
    </>
  );
}
