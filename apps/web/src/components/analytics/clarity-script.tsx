import Script from "next/script";

import { CLARITY_PROJECT_ID, isClarityEnabled } from "@/config/analytics";
import { clarityInitScript } from "@/lib/analytics/clarity";

/**
 * Microsoft Clarity with its consent settings (lib/analytics/clarity.ts).
 * `lazyOnload` waits until the browser is idle, so it never delays the first
 * paint or reading (Core Web Vitals). Recitation audio is never recorded:
 * Clarity captures page structure and pointer events, not the microphone.
 */
export function ClarityScript() {
  if (!isClarityEnabled) return null;

  return (
    <Script id="microsoft-clarity" strategy="lazyOnload">
      {clarityInitScript(CLARITY_PROJECT_ID)}
    </Script>
  );
}
