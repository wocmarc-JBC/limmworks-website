import { ArrowRight, ClipboardCheck, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/button-link";
import { getWhatsappHref } from "@/data/site";

export function PageHero({
  eyebrow,
  title,
  body,
  image,
  imageAlt,
  imagePosition = "center 54%",
  ctaHref,
  ctaLabel = "Start Project Review",
  serviceSlug,
  reviewItems = [
    "Floor plan or existing layout",
    "Site photos and rough scope",
    "Budget range and preferred timing",
  ],
  secondaryAction = { href: "/gallery", label: "View Our Works" },
  featuredProject,
}: {
  eyebrow: string;
  title: string;
  body: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  ctaHref?: string;
  ctaLabel?: string;
  serviceSlug?: string;
  reviewItems?: string[];
  secondaryAction?: { href: string; label: string; isWhatsApp?: boolean };
  featuredProject?: { href: string; title: string; image: string };
}) {
  const primaryCtaEvent = ctaHref ? "start_project_review_click" : "whatsapp_click";

  return (
    <section className="relative isolate overflow-hidden bg-[var(--limm-ink)] text-white">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <Image
          alt={imageAlt}
          className="pointer-events-none object-cover"
          fill
          priority
          sizes="100vw"
          src={image}
          style={{ objectPosition: imagePosition }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(31,38,31,0.88),rgba(31,38,31,0.58),rgba(31,38,31,0.18),rgba(31,38,31,0.04))]" />
        <div className="absolute inset-y-0 left-0 w-[64%] bg-[radial-gradient(circle_at_18%_52%,rgba(31,38,31,0.74),rgba(31,38,31,0.30)_52%,transparent_78%)]" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[rgba(31,38,31,0.90)] to-transparent" />
      </div>
      <div className="mx-auto grid min-h-[60svh] w-full max-w-7xl items-end gap-8 px-4 py-14 sm:px-6 md:min-h-[66svh] md:py-[4.5rem] lg:grid-cols-[1fr_360px] lg:px-8">
        <div className="max-w-3xl [text-shadow:0_2px_24px_rgba(0,0,0,0.26)]">
          <p className="text-sm font-semibold text-[var(--limm-sage)]">{eyebrow}</p>
          <h1 className="mt-4 text-balance text-4xl font-semibold leading-tight md:text-[4rem]">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-white/82 md:text-lg">
            {body}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <ButtonLink
              href={ctaHref ?? getWhatsappHref()}
              icon={featuredProject
                ? <ClipboardCheck aria-hidden="true" size={18} />
                : <MessageCircle aria-hidden="true" size={18} />}
              trackingEvent={primaryCtaEvent}
              trackingLabel={ctaLabel}
              trackingLocation="page_hero"
              trackingServiceSlug={serviceSlug}
            >
              {ctaLabel}
            </ButtonLink>
            <ButtonLink
              href={secondaryAction.href}
              icon={secondaryAction.isWhatsApp
                ? <MessageCircle aria-hidden="true" size={18} />
                : <ArrowRight aria-hidden="true" size={18} />}
              trackingEvent={secondaryAction.isWhatsApp ? "whatsapp_click" : undefined}
              trackingLabel={secondaryAction.label}
              trackingLocation="page_hero"
              trackingServiceSlug={serviceSlug}
              variant="ghost"
            >
              {secondaryAction.label}
            </ButtonLink>
          </div>
        </div>
        {featuredProject ? (
          <Link
            className="group flex items-center gap-4 self-end rounded-lg border border-white/22 bg-white/12 p-3 shadow-[0_24px_70px_rgba(0,0,0,0.22)] backdrop-blur transition hover:bg-white/20 lg:flex-col lg:items-stretch lg:p-4"
            href={featuredProject.href}
          >
            <Image
              alt=""
              className="h-14 w-24 shrink-0 rounded-md object-cover lg:aspect-video lg:h-auto lg:w-full"
              height={180}
              sizes="(min-width: 1024px) 328px, 96px"
              src={featuredProject.image}
              width={328}
            />
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--limm-sage)]">Completed condo project</p>
                <p className="mt-1 text-sm font-semibold leading-snug">{featuredProject.title}</p>
              </div>
              <ArrowRight aria-hidden="true" className="shrink-0 transition group-hover:translate-x-0.5" size={18} />
            </div>
          </Link>
        ) : (
          <div className="hidden rounded-lg border border-white/22 bg-white/12 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.22)] backdrop-blur md:block">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-white/12 text-[var(--limm-gold-soft)]">
                <ClipboardCheck aria-hidden="true" size={20} />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">For a useful review</p>
                <p className="text-xs text-white/66">Prepare practical project context.</p>
              </div>
            </div>
            <ul className="mt-5 grid gap-2 text-sm text-white/78">
              {reviewItems.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
