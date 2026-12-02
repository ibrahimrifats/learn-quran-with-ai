import type { MetadataRoute } from "next";

import { SITE_URL } from "@/config/site-url";

/** robots.txt: everything public may be indexed; private endpoints may not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/monitoring"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
