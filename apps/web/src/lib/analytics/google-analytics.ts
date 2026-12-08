/**
 * Google Analytics 4 snippet, built as plain strings so it can be unit-tested
 * without a browser. The id is checked against GA4's format before it ever
 * reaches the page, so a bad value can't inject script.
 */

const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{4,16}$/;

export function isValidMeasurementId(id: string): boolean {
  return MEASUREMENT_ID_PATTERN.test(id);
}

export function gaScriptUrl(id: string): string {
  return `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
}

/**
 * Google's standard queue (`dataLayer`), so calls made before gtag.js
 * arrives still count. Google signals and ad personalisation are off: Noor
 * shows no ads, and the privacy policy promises no advertising use.
 */
export function gaInitScript(id: string): string {
  const config = { allow_google_signals: false, allow_ad_personalization_signals: false };
  return [
    "window.dataLayer=window.dataLayer||[];",
    "function gtag(){dataLayer.push(arguments);}",
    "gtag('js',new Date());",
    `gtag('config',${JSON.stringify(id)},${JSON.stringify(config)});`,
  ].join("");
}

/**
 * Fires a lightweight, non-PII Google Analytics 4 event when gtag is loaded.
 * Safe no-op on the server, when GA is unconfigured, or when blocked.
 */
export function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag !== "function") return;
  try {
    gtag("event", name, params ?? {});
  } catch {
    // Analytics must never break user flows.
  }
}
