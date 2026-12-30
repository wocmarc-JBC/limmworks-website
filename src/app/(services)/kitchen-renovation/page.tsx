import type { Metadata } from "next";
import Link from "next/link";
import { ServicePage } from "@/components/service-page";
import { getService } from "@/data/services";
import { buildMetadata } from "@/lib/seo";

const service = getService("kitchen-renovation")!;

export const metadata: Metadata = buildMetadata({
  title: service.title,
  description: service.metaDescription,
  path: service.path,
  image: service.image,
});

export default function KitchenRenovationPage() {
  return (
    <>
      <ServicePage service={service} />
      <section className="border-t border-[var(--limm-line)] bg-[var(--limm-cream)] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-xl font-semibold text-[var(--limm-ink)]">Planning kitchen works around HDB HIP?</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--limm-muted)]">Review the private renovation scope and official HIP timing before deciding on a sequence.</p>
          <Link href="/hip-kitchen-renovation" className="mt-3 inline-block font-semibold text-[var(--limm-clay)] underline">Explore HIP kitchen renovation planning</Link>
        </div>
      </section>
    </>
  );
}
