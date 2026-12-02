import type { MetadataRoute } from "next";

import { AI_TRAINING_CRAWLERS, PRIVATE_PATHS, SEARCH_CRAWLERS } from "./site-config";

/**
 * robots.txt rules. Search crawlers (including those behind ChatGPT search,
 * Claude and Perplexity answers) are named explicitly and always allowed on
 * public pages. Training crawlers follow one switch, so opting out of AI
 * training can never remove the site from search by mistake.
 *
 * robots.txt is a request, not access control: private data is protected
 * by authentication and Row Level Security, never by this file.
 */
export function robotsRules(allowTraining: boolean): MetadataRoute.Robots["rules"] {
  return [
    { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    { userAgent: SEARCH_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS },
    allowTraining
      ? { userAgent: AI_TRAINING_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS }
      : { userAgent: AI_TRAINING_CRAWLERS, disallow: "/" },
  ];
}
