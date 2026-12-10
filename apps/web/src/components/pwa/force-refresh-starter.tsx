"use client";

import dynamic from "next/dynamic";

/**
 * TEMPORARY (December 2026): delete with force-refresh-prompt.tsx.
 * Loaded after hydration (ssr: false), so the one-time check never adds to
 * the page's first-load JavaScript or its cached HTML.
 */
const ForceRefreshPrompt = dynamic(() => import("./force-refresh-prompt").then((module) => module.ForceRefreshPrompt), {
  ssr: false,
});

export function ForceRefreshStarter() {
  return <ForceRefreshPrompt />;
}
