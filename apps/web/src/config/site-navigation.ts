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
  faq: "/faq",
  terms: "/terms",
  surah: (slug: string) => `/surah/${slug}`,
  surahWithAi: (slug: string) => `/surah/${slug}?mode=ai`,
  surahMemorize: (slug: string) => `/surah/${slug}?mode=memorize`,
  ayah: (slug: string, ayahNumber: number) => `/surah/${slug}/${ayahNumber}`,
  mushafPage: (mushaf: string, page: number) => `/mushaf/${mushaf}/${page}`,
} as const;

/** The app's main sections: the phone tab bar and the tablet/desktop sidebar (design). */
export const APP_TABS = ["home", "learn", "saved", "settings"] as const;
export type AppTab = (typeof APP_TABS)[number];

export const TAB_HREFS: Record<AppTab, string> = {
  home: routes.home,
  learn: routes.learn,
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
      { label: text.footer.faq, href: routes.faq },
      { label: text.footer.contact, href: routes.contact },
      { label: text.footer.privacy, href: routes.privacy },
      { label: text.footer.terms, href: routes.terms },
    ],
  },
];
