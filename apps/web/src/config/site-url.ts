/** The production address. Public, not a secret, so it lives in code. */
const PRODUCTION_SITE_URL = "https://learnquranwithai.org";

/**
 * The public site address, for absolute links in sitemap.xml, robots.txt,
 * canonical/hreflang tags and social previews. NEXT_PUBLIC_SITE_URL wins
 * (localhost in .env.development, or a preview host); a production build
 * without it still points at the real domain, never at localhost.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? PRODUCTION_SITE_URL : "http://localhost:3000")
).replace(/\/+$/, "");
