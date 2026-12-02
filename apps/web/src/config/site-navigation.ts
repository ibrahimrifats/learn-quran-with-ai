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
  surahListAnchor: "/#surahs",
  about: "/about",
  contact: "/contact",
  privacy: "/privacy",
  faq: "/faq",
  terms: "/terms",
  surah: (slug: string) => `/surah/${slug}`,
  surahWithAi: (slug: string) => `/surah/${slug}?mode=ai`,
  ayah: (slug: string, ayahNumber: number) => `/surah/${slug}/${ayahNumber}`,
} as const;

// Functions, not constants: the labels depend on the visitor's language.
export const getHeaderLinks = (text: UiText): NavigationLink[] => [
  { label: text.nav.home, href: routes.home },
  { label: text.nav.blog, href: routes.blog },
];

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
      { label: text.hero.practiceAction, href: routes.surahListAnchor },
      { label: text.surahs.readWithAi, href: routes.surahListAnchor },
      { label: text.surahs.startReading, href: routes.surahListAnchor },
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
