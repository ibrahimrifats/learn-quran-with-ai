import { CONTACT_EMAIL } from "@/config/project";
import type { UiText } from "@/i18n/ui-text/build-ui-text";

export interface NavigationLink {
  label: string;
  href: string;
}

export interface NavigationGroup {
  title: string;
  links: NavigationLink[];
}

export const routes = {
  home: "/",
  blog: "/blog",
  login: "/login",
  surahList: "/surah",
  learn: "/learn",
  practice: "/practice",
  saved: "/saved",
  dashboard: "/dashboard",
  settings: "/settings",
  languages: "/settings/language",
  about: "/about",
  // There is no contact page: "Contact" opens an email to CONTACT_EMAIL.
  contact: `mailto:${CONTACT_EMAIL}`,
  privacy: "/privacy",
  privacyPolicy: "/privacy-policy",
  deleteAccount: "/delete-account",
  faq: "/faq",
  terms: "/terms",
  surah: (slug: string) => `/surah/${slug}`,
  surahWithAi: (slug: string) => `/surah/${slug}?mode=ai`,
  surahMemorize: (slug: string) => `/surah/${slug}?mode=memorize`,
  /** Opens the reader and starts recitation playback at the given ayah (read in the browser, so the page stays static). */
  surahListen: (slug: string, ayah: number) => `/surah/${slug}?listen=${ayah}#ayah-${ayah}`,
  ayah: (slug: string, ayahNumber: number) => `/surah/${slug}/${ayahNumber}`,
  ramadan: "/ramadan",
  leaderboard: "/leaderboard",
  whoBuiltIt: "/who-built-it",
  verseCards: "/verse-cards",
  /** The card editor with this ayah already chosen (read in the browser, so the page stays static). */
  verseCard: (surah: number, ayah: number) => `/verse-cards?ref=${surah}:${ayah}`,
  verseCardAnimated: (surah?: number, ayah?: number) =>
    surah && ayah ? `/verse-cards/animated?ref=${surah}:${ayah}` : "/verse-cards/animated",
} as const;

/** The app's main sections, in the tablet/desktop sidebar and header (design). */
export const APP_TABS = ["home", "learn", "dashboard", "saved", "settings"] as const;
export type AppTab = (typeof APP_TABS)[number];

/**
 * The phone tab bar has room for four: Saved lives inside Dashboard there
 * (maintainer, 2026-12-08), and the Dashboard tab stays lit on the Saved page.
 */
export const PHONE_TABS = ["home", "learn", "dashboard", "settings"] as const satisfies readonly AppTab[];

/** The phone tab that represents a section, e.g. Saved → Dashboard. */
export const phoneTabFor = (tab: AppTab | null): AppTab | null => (tab === "saved" ? "dashboard" : tab);

export const TAB_HREFS: Record<AppTab, string> = {
  home: routes.home,
  learn: routes.learn,
  dashboard: routes.dashboard,
  saved: routes.saved,
  settings: routes.settings,
};

// Functions, not constants: the labels depend on the visitor's language.
export const getFooterGroups = (text: UiText): NavigationGroup[] => [
  {
    title: text.footer.explore,
    links: [
      { label: text.nav.home, href: routes.home },
      { label: text.nav.blog, href: routes.blog },
      { label: text.footer.allSurahs, href: routes.surahList },
      { label: text.footer.leaderboard, href: routes.leaderboard },
    ],
  },
  {
    title: text.footer.practice,
    links: [
      { label: text.hero.practiceAction, href: routes.practice },
      { label: text.surahs.readWithAi, href: routes.practice },
      { label: text.surahs.startReading, href: routes.surahList },
    ],
  },
  {
    title: text.footer.company,
    links: [
      { label: text.footer.about, href: routes.about },
      { label: text.footer.whoBuiltIt, href: routes.whoBuiltIt },
      { label: text.footer.faq, href: routes.faq },
      { label: text.footer.contact, href: routes.contact },
      { label: text.footer.privacy, href: routes.privacy },
      { label: text.footer.terms, href: routes.terms },
    ],
  },
];
