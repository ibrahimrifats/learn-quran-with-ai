import Script from "next/script";

import { CLARITY_PROJECT_ID, isClarityEnabled } from "@/config/analytics";

/**
 * Microsoft's Clarity loader, unchanged except for the id. `lazyOnload`
 * waits until the browser is idle, so it never delays the first paint or
 * reading (Core Web Vitals). Recitation audio is never recorded: Clarity
 * captures page structure and pointer events, not the microphone.
 */
export function ClarityScript() {
  if (!isClarityEnabled) return null;

  return (
    <Script id="microsoft-clarity" strategy="lazyOnload">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(CLARITY_PROJECT_ID)});`}
    </Script>
  );
}
