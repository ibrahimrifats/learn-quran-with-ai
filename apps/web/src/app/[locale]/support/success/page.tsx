import { notFound } from "next/navigation";

/**
 * Placeholder: this feature is planned but not built yet, so the route
 * answers with the regular not-found page. Replace this file when the
 * feature is implemented.
 *
 * `instant = false`: the route only 404s, so there is no static shell for
 * Cache Components to validate (same as [...missing]/page.tsx).
 */
export const instant = false;

export default function PlannedPage() {
  notFound();
}
