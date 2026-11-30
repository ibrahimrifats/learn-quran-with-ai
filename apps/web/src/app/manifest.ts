import type { MetadataRoute } from "next";

import { getUiText } from "@/i18n/ui-text";

const BRAND_BACKGROUND = "#07090b";

export default function manifest(): MetadataRoute.Manifest {
  const text = getUiText();

  return {
    id: "/",
    name: text.brand.name,
    short_name: text.brand.name,
    description: text.brand.tagline,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND_BACKGROUND,
    theme_color: BRAND_BACKGROUND,
    categories: ["education", "books"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
