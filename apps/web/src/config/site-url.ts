/** The public site address, for absolute links in sitemap.xml, robots.txt and social previews. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
