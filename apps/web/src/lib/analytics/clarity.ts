/**
 * Microsoft Clarity snippet, built as a plain string so it can be unit-tested
 * without a browser (same approach as google-analytics.ts).
 */

const PROJECT_ID_PATTERN = /^[a-z0-9]{6,16}$/;

/**
 * Time zones of Europe (EEA, UK, Switzerland and neighbours) plus the
 * Atlantic islands that belong to EEA countries. Clarity itself keeps these
 * readers cookieless until they consent; granting analytics for them here
 * would set cookies without asking. Wider than the EEA on purpose: a false
 * match only costs session linking, a miss would cost consent.
 */
const EUROPEAN_TIME_ZONE = /^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)$)/;

export function isValidClarityProjectId(id: string): boolean {
  return PROJECT_ID_PATTERN.test(id);
}

export function isEuropeanTimeZone(timeZone: string): boolean {
  return EUROPEAN_TIME_ZONE.test(timeZone);
}

/**
 * Microsoft's loader, unchanged except for the id, then Consent API v2.
 * Calls made before clarity.js arrives wait in its queue (`clarity.q`).
 * - ad_Storage is always denied: the privacy policy promises Clarity is never
 *   used for advertising, so no data goes to Microsoft Ads.
 * - analytics_Storage is granted outside Europe (multi-page sessions, funnels
 *   and returning visitors keep working, as before) and denied in Europe,
 *   which is what Clarity already does there without a consent banner.
 */
export function clarityInitScript(id: string): string {
  return [
    "(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};",
    't=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;',
    "y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);",
    `})(window,document,"clarity","script",${JSON.stringify(id)});`,
    'var tz="";try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch(e){}',
    `window.clarity("consentv2",{ad_Storage:"denied",analytics_Storage:${EUROPEAN_TIME_ZONE}.test(tz)?"denied":"granted"});`,
  ].join("");
}
