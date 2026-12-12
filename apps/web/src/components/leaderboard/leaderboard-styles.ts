import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

/**
 * Pure white, borderless section surface for the monochrome leaderboard.
 * Intentionally stays pure white with black typography regardless of app theme.
 */
export const LEADERBOARD_GLASS_CARD = cn(
  layoutClasses.leaderboard.card,
  "bg-white text-black",
);

/** Converts an ISO 3166-1 alpha-2 code (e.g. "US", "BD") to its Unicode flag emoji. */
export function countryCodeToFlag(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "🌍";
  const base = 0x1f1e6;
  return String.fromCodePoint(base + upper.charCodeAt(0) - 65, base + upper.charCodeAt(1) - 65);
}
