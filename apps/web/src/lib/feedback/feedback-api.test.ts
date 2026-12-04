import { describe, expect, it } from "vitest";

import { validateFeedback, type FeedbackInput } from "./feedback-api";

const base: FeedbackInput = { rating: null, message: "", email: "", locale: "en", pagePath: "/" };

describe("validateFeedback", () => {
  it("needs a rating or a message", () => {
    expect(validateFeedback(base, true)).toBe("contentRequired");
    expect(validateFeedback({ ...base, message: "   " }, true)).toBe("contentRequired");
  });

  it("accepts a rating alone, or a message alone, for a signed-in user", () => {
    expect(validateFeedback({ ...base, rating: 5 }, true)).toBeNull();
    expect(validateFeedback({ ...base, message: "Great" }, true)).toBeNull();
  });

  it("asks guests for a valid email", () => {
    expect(validateFeedback({ ...base, rating: 4 }, false)).toBe("emailRequired");
    expect(validateFeedback({ ...base, rating: 4, email: "nope" }, false)).toBe("emailInvalid");
    expect(validateFeedback({ ...base, rating: 4, email: "a@b.co" }, false)).toBeNull();
  });

  it("rejects messages over 1000 characters", () => {
    expect(validateFeedback({ ...base, message: "x".repeat(1001) }, true)).toBe("messageTooLong");
    expect(validateFeedback({ ...base, message: "x".repeat(1000) }, true)).toBeNull();
  });
});
