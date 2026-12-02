import { REPOSITORY_URL } from "@/config/project";
import { SITE_URL } from "@/config/site-url";

export { SITE_URL };

/** The brand as search engines and AI answers should name it. Not translated: it is a name. */
export const SITE_NAME = "Noor";

/** Paths no crawler needs: private endpoints and error tunnels. */
export const PRIVATE_PATHS = ["/api/", "/monitoring"];

/**
 * Search crawlers, including the ones that feed AI answers (ChatGPT search,
 * Claude, Perplexity). Listed by name so a future "block AI" rule for
 * training bots can never hide the site from search by accident.
 */
export const SEARCH_CRAWLERS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
];

/** Crawlers that collect text to train AI models. Separate from search above. */
export const AI_TRAINING_CRAWLERS = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot"];

/**
 * Maintainer decision (2026-12-02): allowed. The site is free and
 * educational, and the Quran text and translations are already public with
 * attribution. Set to false to opt out of training; search is unaffected.
 */
export const ALLOW_AI_TRAINING_CRAWLERS = true;

/** Official profiles of the project, for Organization `sameAs`. */
export const SAME_AS = [REPOSITORY_URL];

/** Turns an app path ("/bn/surah/x") into an absolute URL. */
export function absoluteUrl(path: string) {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}
