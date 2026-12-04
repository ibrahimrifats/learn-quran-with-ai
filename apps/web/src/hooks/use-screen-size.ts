"use client";

import { useSyncExternalStore } from "react";

import type { ScreenSize } from "@/lib/reader/reader-settings";

// The same breakpoints as --breakpoint-tablet / --breakpoint-desktop in globals.css.
const TABLET_QUERY = "(min-width: 641px)";
const DESKTOP_QUERY = "(min-width: 901px)";

function subscribe(onChange: () => void) {
  const queries = [window.matchMedia(TABLET_QUERY), window.matchMedia(DESKTOP_QUERY)];
  queries.forEach((query) => query.addEventListener("change", onChange));
  return () => queries.forEach((query) => query.removeEventListener("change", onChange));
}

function getSnapshot(): ScreenSize {
  if (window.matchMedia(DESKTOP_QUERY).matches) return "desktop";
  if (window.matchMedia(TABLET_QUERY).matches) return "tablet";
  return "phone";
}

/** Which layout breakpoint the window is in; "phone" on the server. */
export function useScreenSize(): ScreenSize {
  return useSyncExternalStore(subscribe, getSnapshot, () => "phone");
}
