import type { MetadataRoute } from "next";

import en from "@/i18n/messages/en.json";
import { buildUiText } from "@/i18n/ui-text/build-ui-text";

const BRAND_BACKGROUND = "#0c1014";

export default function manifest(): MetadataRoute.Manifest {
  // The manifest is one file for every visitor (outside [locale]), so English.
  const text = buildUiText(en, "en");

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
