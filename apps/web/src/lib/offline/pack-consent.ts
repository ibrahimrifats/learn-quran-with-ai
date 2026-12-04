/**
 * Whether to download the Quran pack for a language without asking.
 *
 *   auto → the first language (the install) and any language the reader
 *          already said yes to: download in the background, as before.
 *   ask  → a language the reader switched to later: show the prompt.
 *   skip → the reader said "Not now" for it: pages load from the internet.
 *
 * Pure (no storage, no DOM) so the rules are unit-tested.
 */
export type PackDecision = "auto" | "ask" | "skip";

export interface PackConsent {
  accepted: string[];
  declined: string[];
}

export const EMPTY_CONSENT: PackConsent = { accepted: [], declined: [] };

export function decidePack(consent: PackConsent, locale: string): PackDecision {
  if (consent.accepted.includes(locale)) return "auto";
  if (consent.declined.includes(locale)) return "skip";
  return consent.accepted.length === 0 ? "auto" : "ask";
}

export function acceptLocale(consent: PackConsent, locale: string): PackConsent {
  return {
    accepted: consent.accepted.includes(locale) ? consent.accepted : [...consent.accepted, locale],
    declined: consent.declined.filter((code) => code !== locale),
  };
}

export function declineLocale(consent: PackConsent, locale: string): PackConsent {
  return {
    accepted: consent.accepted.filter((code) => code !== locale),
    declined: consent.declined.includes(locale) ? consent.declined : [...consent.declined, locale],
  };
}

const LOCALE_CODE = /^[a-z]{2,3}$/;

/** Reads what localStorage held; anything malformed counts as no answer yet. */
export function parseConsent(raw: string | null): PackConsent {
  if (!raw) return EMPTY_CONSENT;
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof PackConsent, unknown>>;
    const codes = (list: unknown) =>
      Array.isArray(list) ? list.filter((code): code is string => typeof code === "string" && LOCALE_CODE.test(code)) : [];
    return { accepted: codes(value.accepted), declined: codes(value.declined) };
  } catch {
    return EMPTY_CONSENT;
  }
}
