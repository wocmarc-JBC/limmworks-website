import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { getService } from "@/data/services";
import { buildMetadata } from "@/lib/seo";

const service = getService("landed-renovation")!;

// Periodic regeneration removes expired media from server-rendered HTML.
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  title: service.homeownerGuide?.title ?? service.title,
  description: service.metaDescription,
  path: service.path,
  image: service.image,
});

export default function LandedRenovationPage() {
  return <ServicePage service={service} />;
}
