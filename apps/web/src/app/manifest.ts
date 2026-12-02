import type { MetadataRoute } from "next";

import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import en from "@/i18n/messages/en.json";
import { buildUiText } from "@/i18n/ui-text/build-ui-text";

const BRAND_BACKGROUND = "#0c1014";

const SHORTCUT_ICONS = [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }];

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  // The manifest is one file for every visitor (outside [locale]), so English.
  const text = buildUiText(en, "en");
  const opening = await services.surahs.findBySlug("al-fatihah", "en");

  return {
    id: "/",
    name: text.brand.name,
    short_name: text.brand.name,
    description: text.brand.description,
    lang: "en",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND_BACKGROUND,
    theme_color: BRAND_BACKGROUND,
    categories: ["education", "books", "lifestyle"],
    prefer_related_applications: false,
    // Long-press on the installed app icon: straight to reading.
    shortcuts: [
      { name: text.footer.allSurahs, short_name: text.surahs.title, url: routes.surahList, icons: SHORTCUT_ICONS },
      ...(opening ? [{ name: opening.nameTransliterated, url: routes.surah(opening.slug), icons: SHORTCUT_ICONS }] : []),
    ],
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
