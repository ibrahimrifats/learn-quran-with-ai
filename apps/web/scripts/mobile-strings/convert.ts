/**
 * Turns the web's message files (src/i18n/messages/{code}.json) into native
 * string files, so the iOS and Android apps show exactly the web's wording
 * and en.json stays the one source of truth (INVARIANTS.md #10).
 *
 * The web format: nested keys, "{name}" placeholders, plural objects keyed
 * by CLDR category, and arrays. Native formats have none of these, so:
 *   - nested keys and arrays are flattened: faq.items.0.q
 *   - placeholders become positional arguments, numbered by their order in
 *     en.json, so a translation that reorders words still gets the right one
 *   - plurals become .stringsdict (iOS) and <plurals> (Android); both pick
 *     the form with the same CLDR rules as Intl.PluralRules on the web.
 *
 * Pure functions only (no file access), so the conversion is unit-tested.
 */

export const PLURAL_CATEGORIES = ["zero", "one", "two", "few", "many", "other"] as const;
export type PluralForms = Partial<Record<(typeof PLURAL_CATEGORIES)[number], string>>;

export type MessageValue = string | PluralForms;
export type FlatMessages = Map<string, MessageValue>;

/** The plural form is always chosen by this placeholder, as on the web. */
export const PLURAL_COUNT_NAME = "count";

const PLACEHOLDER = /\{([A-Za-z][A-Za-z0-9_]*)\}/g;

export function isPluralForms(value: unknown): value is PluralForms {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return (
    keys.length > 0 &&
    keys.includes("other") &&
    keys.every((key) => (PLURAL_CATEGORIES as readonly string[]).includes(key))
  );
}

/** Nested messages → "a.b.c" keys. Arrays use their index as a key segment. */
export function flattenMessages(messages: unknown, prefix = "", out: FlatMessages = new Map()): FlatMessages {
  if (typeof messages === "string") {
    out.set(prefix, messages);
  } else if (isPluralForms(messages)) {
    out.set(prefix, messages);
  } else if (Array.isArray(messages)) {
    messages.forEach((item, index) => flattenMessages(item, join(prefix, String(index)), out));
  } else if (messages && typeof messages === "object") {
    for (const [key, value] of Object.entries(messages)) flattenMessages(value, join(prefix, key), out);
  }
  return out;
}

const join = (prefix: string, key: string) => (prefix ? `${prefix}.${key}` : key);

const textsOf = (value: MessageValue) => (typeof value === "string" ? [value] : Object.values(value));

/** Placeholder names in order of first appearance, e.g. ["surah", "ayah"]. */
export function placeholderNames(value: MessageValue): string[] {
  const names: string[] = [];
  for (const text of textsOf(value)) {
    for (const match of text.matchAll(PLACEHOLDER)) if (!names.includes(match[1])) names.push(match[1]);
  }
  return names;
}

export type Platform = "ios" | "android";

/**
 * "{surah} · Ayah {ayah}" → "%1$@ · Ayah %2$@" (iOS) or "%1$s · Ayah %2$s".
 * `args` is the English order. The plural count is an integer, every other
 * argument a string: callers format numbers for the locale before passing them.
 * A literal "%" is doubled only when the text is formatted (it has arguments).
 */
export function toNativeFormat(text: string, args: string[], platform: Platform, key: string): string {
  const escaped = args.length > 0 ? text.replaceAll("%", "%%") : text;
  return escaped.replace(PLACEHOLDER, (_whole, name: string) => {
    const position = args.indexOf(name) + 1;
    if (position === 0) throw new Error(`${key}: placeholder {${name}} is not in en.json`);
    if (name === PLURAL_COUNT_NAME) return platform === "ios" ? `%${position}$lld` : `%${position}$d`;
    return platform === "ios" ? `%${position}$@` : `%${position}$s`;
  });
}

/**
 * "home.continueReading" → "home_continueReading" (a valid Android resource
 * name). Any other character ("verseCards.ratios.1:1") also becomes "_";
 * assertUniqueAndroidNames catches the rare clash this could cause.
 */
export function androidName(key: string): string {
  const name = key.replace(/[^A-Za-z0-9_]/g, "_");
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name)) throw new Error(`${key}: cannot become an Android resource name`);
  return name;
}

/** "faq.items.0.q" → "faqItems0Q" (a Swift identifier for the generated key list). */
export function swiftName(key: string): string {
  return key
    .split(/[^A-Za-z0-9]/)
    .filter(Boolean)
    .map((part, index) => (index === 0 ? part : part[0].toUpperCase() + part.slice(1)))
    .join("");
}

/** Locale code → Android resource folder: "bn" → "values-bn", "ceb" → "values-b+ceb". */
export function androidValuesFolder(code: string, sourceCode: string): string {
  if (code === sourceCode) return "values";
  return /^[a-z]{2}$/.test(code) ? `values-${code}` : `values-b+${code}`;
}

const xmlEscape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** Android string resources need quotes, apostrophes and leading @/? escaped. */
export function androidEscape(text: string): string {
  return xmlEscape(text.replaceAll("\\", "\\\\"))
    .replaceAll('"', '\\"')
    .replaceAll("'", "\\'")
    .replaceAll("\n", "\\n")
    .replace(/^([@?])/, "\\$1");
}

/** .strings files: a double-quoted string literal. */
export function stringsEscape(text: string): string {
  return text.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\n", "\\n");
}

export { xmlEscape as plistEscape };

/** The English argument list of every key; translations are numbered by it. */
export function argumentTable(source: FlatMessages): Map<string, string[]> {
  return new Map([...source].map(([key, value]) => [key, placeholderNames(value)]));
}

/**
 * Keys a translation may use: those in English with the same kind (text vs
 * plural). Anything else is dropped, so the app falls back to English for it.
 */
export function matchingEntries(source: FlatMessages, target: FlatMessages): [string, MessageValue][] {
  return [...target].filter(([key, value]) => {
    const english = source.get(key);
    return english !== undefined && typeof english === typeof value;
  });
}
