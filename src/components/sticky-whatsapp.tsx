"use client";

import { usePathname } from "next/navigation";
import { hipKitchenMessage, hipKitchenPath } from "@/lib/hip-kitchen-enquiry";
import { MessageCircle } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { getWhatsappHref } from "@/data/site";

export function StickyWhatsapp() {
  const hipKitchen = usePathname() === hipKitchenPath;
  const whatsappHref = getWhatsappHref(hipKitchen ? hipKitchenMessage : undefined);
  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 hidden md:block">
        <ButtonLink
          className="shadow-xl"
          href={whatsappHref}
          icon={<MessageCircle aria-hidden="true" size={18} />}
          trackingEvent="whatsapp_click"
          trackingServiceSlug={hipKitchen ? "hip-kitchen-renovation" : undefined}
          trackingLabel="WhatsApp LIMM Works"
          trackingLocation="sticky_desktop"
          variant="dark"
        >
          WhatsApp LIMM Works
        </ButtonLink>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--limm-line)] bg-[rgba(248,242,232,0.96)] px-3 py-2 shadow-[0_-6px_18px_rgba(17,24,39,0.1)] backdrop-blur md:hidden">
        <ButtonLink
          className="min-h-10 w-full px-3 py-2 text-sm shadow-sm"
          href={whatsappHref}
          icon={<MessageCircle aria-hidden="true" size={18} />}
          trackingEvent="whatsapp_click"
          trackingServiceSlug={hipKitchen ? "hip-kitchen-renovation" : undefined}
          trackingLabel="WhatsApp"
          trackingLocation="sticky_mobile"
          variant="dark"
        >
          WhatsApp
        </ButtonLink>
      </div>
    </>
  );
}
