import { describe, expect, it } from "vitest";

import { ignoredBrowserErrors, sentryOptions } from "./sentry-options";

const isIgnored = (message: string) => ignoredBrowserErrors.some((pattern) => pattern.test(message));

describe("ignoredBrowserErrors", () => {
  it("drops the browser noise seen in production (Sentry WEB-14, WEB-15)", () => {
    expect(isIgnored("ResizeObserver loop limit exceeded")).toBe(true);
    expect(isIgnored("undefined is not an object (evaluating 'window.webkit.messageHandlers')")).toBe(true);
  });

  it("still reports real errors that only mention the same words", () => {
    expect(isIgnored("ResizeObserver loop limit exceeded in ayah-list")).toBe(false);
    expect(isIgnored("undefined is not an object (evaluating 'window.webkit.messageHandlers.recorder')")).toBe(false);
    expect(isIgnored("Maximum call stack size exceeded.")).toBe(false);
    expect(isIgnored("The object can not be found here.")).toBe(false);
  });

  it("is passed to Sentry.init", () => {
    expect(sentryOptions.ignoreErrors).toBe(ignoredBrowserErrors);
  });
});
