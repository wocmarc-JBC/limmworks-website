"use client";

import { useEffect } from "react";
import { enquiryAttribution } from "@/lib/website-enquiry";
import { hasMarketingOptOut, trackedWhatsappPath } from "@/lib/website-whatsapp-link";
import {
  type AnalyticsEventName,
  type AnalyticsEventParams,
  isAnalyticsEventName,
  trackEvent,
} from "@/lib/analytics";

function inferEvent(link: HTMLAnchorElement): AnalyticsEventName | undefined {
  const href = link.href;

  if (href.startsWith("https://wa.me/")) {
    return "whatsapp_click";
  }

  if (href.startsWith("mailto:")) {
    return "email_click";
  }

  if (href.startsWith("tel:")) {
    return "phone_click";
  }

  return undefined;
}

function getTrackingTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) {
    return null;
  }

  return target.closest<HTMLElement>(
    "[data-analytics-event],a[href^='https://wa.me/'],a[href^='mailto:'],a[href^='tel:']",
  );
}

function getEventName(target: HTMLElement): AnalyticsEventName | undefined {
  const explicitEvent = target.dataset.analyticsEvent;

  if (explicitEvent && isAnalyticsEventName(explicitEvent)) {
    return explicitEvent;
  }

  if (target instanceof HTMLAnchorElement) {
    return inferEvent(target);
  }

  return undefined;
}

function getParams(target: HTMLElement): AnalyticsEventParams {
  return {
    location: target.dataset.analyticsLocation,
    cta_label:
      target.dataset.analyticsLabel ?? target.textContent?.replace(/\s+/g, " ").trim(),
    service_slug: target.dataset.analyticsServiceSlug,
    event_source: target.dataset.analyticsSource ?? "website_click",
  };
}

export function AnalyticsClickListener() {
  useEffect(() => {
    enquiryAttribution();

    function onClick(event: MouseEvent) {
      const target = getTrackingTarget(event.target);

      if (!target) {
        return;
      }

      const eventName = getEventName(target);

      if (!eventName) {
        return;
      }

      trackEvent(eventName, getParams(target));
      if (eventName === "whatsapp_click" && target instanceof HTMLAnchorElement) {
        const browser = window as Window & { dataLayer?: unknown[] };
        const consentNavigator = navigator as Navigator & { globalPrivacyControl?: boolean };
        if (hasMarketingOptOut(browser.dataLayer ?? [], consentNavigator.globalPrivacyControl, navigator.doNotTrack)) return;
        const original = target.dataset.whatsappOriginalHref || target.href;
        const tracked = trackedWhatsappPath(original, enquiryAttribution(), window.location.pathname,
          target.dataset.analyticsLocation || "website_whatsapp", target.dataset.analyticsServiceSlug);
        if (tracked) {
          // Preserve the existing link target and native one-click navigation, including mobile.
          target.dataset.whatsappOriginalHref = original;
          target.href = tracked;
          window.setTimeout(() => {
            target.href = original;
            delete target.dataset.whatsappOriginalHref;
          }, 1000);
        }
      }
    }

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
