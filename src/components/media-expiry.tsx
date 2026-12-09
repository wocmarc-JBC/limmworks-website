"use client";

import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { isMediaFeatureActive, landedMediaFeature } from "@/data/media-features";

// Cached HTML is revalidated on the server. This also removes the placement
// from open or cached pages as soon as the local clock reaches the cutoff.
function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  function schedule() {
    if (timer !== undefined) clearTimeout(timer);
    onChange();
    const remaining = Date.parse(landedMediaFeature.expiresAt) - Date.now();
    if (isMediaFeatureActive()) {
      timer = setTimeout(schedule, Math.min(remaining, 24 * 60 * 60 * 1000));
    }
  }
  schedule();
  window.addEventListener("focus", schedule);
  document.addEventListener("visibilitychange", schedule);
  return () => {
    if (timer !== undefined) clearTimeout(timer);
    window.removeEventListener("focus", schedule);
    document.removeEventListener("visibilitychange", schedule);
  };
}

function getServerSnapshot() {
  // The server renders this guard only for an active feature.
  return true;
}

export function MediaExpiry({ children }: { children: ReactNode }) {
  const active = useSyncExternalStore(subscribe, isMediaFeatureActive, getServerSnapshot);
  return active ? children : null;
}
