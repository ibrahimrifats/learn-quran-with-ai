import { describe, expect, it } from "vitest";

import { gaInitScript, gaScriptUrl, isValidMeasurementId } from "./google-analytics";

describe("isValidMeasurementId", () => {
  it("accepts GA4 measurement ids", () => {
    expect(isValidMeasurementId("G-NZ73908S9T")).toBe(true);
  });

  it("rejects empty, Tag Manager, Universal Analytics and injected values", () => {
    expect(isValidMeasurementId("")).toBe(false);
    expect(isValidMeasurementId("GTM-PRR8SQSK")).toBe(false);
    expect(isValidMeasurementId("UA-12345-1")).toBe(false);
    expect(isValidMeasurementId("G-ABC</script><script>alert(1)")).toBe(false);
    expect(isValidMeasurementId("g-nz73908s9t")).toBe(false);
  });
});

describe("gaScriptUrl", () => {
  it("points at gtag.js with the id", () => {
    expect(gaScriptUrl("G-NZ73908S9T")).toBe("https://www.googletagmanager.com/gtag/js?id=G-NZ73908S9T");
  });
});

describe("gaInitScript", () => {
  const script = gaInitScript("G-NZ73908S9T");

  it("sets up the dataLayer queue before config", () => {
    expect(script.indexOf("window.dataLayer")).toBeLessThan(script.indexOf("gtag('config'"));
  });

  it("configures the id with Google signals and ad personalisation off", () => {
    expect(script).toContain(
      `gtag('config',"G-NZ73908S9T",{"allow_google_signals":false,"allow_ad_personalization_signals":false});`,
    );
  });
});
