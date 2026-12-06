import Script from "next/script";

import { GA_MEASUREMENT_ID, isGaEnabled } from "@/config/analytics";
import { gaInitScript, gaScriptUrl } from "@/lib/analytics/google-analytics";

/**
 * Google Analytics 4, loaded our own way rather than with
 * `@next/third-parties`, whose `afterInteractive` would compete with reading
 * right after hydration. `lazyOnload` waits for browser idle, like Clarity.
 * App Router navigations are counted by GA's Enhanced measurement (history
 * events), so no route listener is needed here.
 */
export function GoogleAnalyticsScript() {
  if (!isGaEnabled) return null;

  return (
    <>
      <Script id="google-analytics-init" strategy="lazyOnload">
        {gaInitScript(GA_MEASUREMENT_ID)}
      </Script>
      <Script id="google-analytics" src={gaScriptUrl(GA_MEASUREMENT_ID)} strategy="lazyOnload" />
    </>
  );
}
