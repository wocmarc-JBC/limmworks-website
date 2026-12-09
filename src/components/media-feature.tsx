import { ArrowUpRight } from "lucide-react";
import { MediaExpiry } from "@/components/media-expiry";
import { isMediaFeatureActive, landedMediaFeature } from "@/data/media-features";

export function MediaFeature({ location }: { location: string }) {
  if (!isMediaFeatureActive()) return null;
  return (
    <MediaExpiry>
      <section aria-label="Sponsored media feature" className="border-y border-[var(--limm-line)] bg-[var(--limm-cream)] px-4 py-7 sm:px-6 md:py-9 lg:px-8" data-media-feature="handymanreviewed">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
          <div className="border-l-2 border-[var(--limm-brass)] pl-4 sm:pl-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--limm-clay)]">As featured in · {landedMediaFeature.publisher}</p>
            <h2 className="mt-2 text-balance text-xl font-semibold leading-snug text-[var(--limm-ink)] md:text-2xl">{landedMediaFeature.title}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--limm-muted)]">Sponsored media feature</p>
          </div>
          <a className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-[var(--limm-line)] bg-[var(--limm-paper)] px-5 py-2.5 text-sm font-semibold text-[var(--limm-ink)] shadow-sm transition hover:border-[var(--limm-brass)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--limm-brass-dark)]" href={landedMediaFeature.url} target="_blank" rel="sponsored noopener noreferrer" data-analytics-event="media_feature_click" data-analytics-location={location} data-analytics-label="Read our Handyman Reviewed feature" data-analytics-source="handymanreviewed">
            Read our feature <ArrowUpRight aria-hidden="true" size={17} />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </section>
    </MediaExpiry>
  );
}
