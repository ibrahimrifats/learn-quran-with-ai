/**
 * Turns an untrusted ?next= value into a path on our own site, or null.
 * Pure function (no Next or DOM imports), shared by the login page and the
 * OAuth callback so both apply exactly the same rule.
 *
 * Checking the string's prefix ("starts with / but not //") is not enough:
 * URL parsers drop tabs and newlines, so "/\t/evil.example" passes that check
 * and then resolves to https://evil.example (an open redirect). Instead the
 * value is parsed the same way the browser will parse it, and kept only if
 * it stays on our origin.
 */

/** Any origin works: we only compare it with itself. */
const PROBE_ORIGIN = "https://return-path.invalid";

export function safeReturnPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/")) return null;

  let url: URL;
  try {
    url = new URL(next, PROBE_ORIGIN);
  } catch {
    return null;
  }

  if (url.origin !== PROBE_ORIGIN) return null;
  return url.pathname + url.search + url.hash;
}
