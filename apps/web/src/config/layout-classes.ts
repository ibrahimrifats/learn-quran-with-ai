/**
 * Responsive size settings for the whole UI, kept in one place so a layout
 * change is a one-line edit.
 *
 * Breakpoints (see globals.css):
 *   mobile  → base classes (no prefix), up to 640px
 *   tablet: → 641px and up
 *   desktop: → 901px and up
 *
 * Tailwind scans this file, so any class written here is generated.
 */
export const layoutClasses = {
  pageContainer: "mx-auto w-full max-w-[1160px] px-4 tablet:px-6",

  hero: {
    content: "pt-14 pb-16 tablet:pt-[72px]",
    title: "max-w-[820px] text-[clamp(38px,6vw,68px)]",
    subtitle: "max-w-[560px]",
    searchBar: "w-full max-w-[720px]",
  },

  popover: {
    install: "w-[min(340px,calc(100vw-32px))]",
    mobileMenu: "w-[min(280px,calc(100vw-32px))]",
    language: "w-[min(320px,calc(100vw-32px))]",
    account: "w-[min(280px,calc(100vw-32px))]",
  },

  auth: {
    card: "w-full max-w-[420px]",
  },

  surahTable: {
    columns:
      "desktop:grid-cols-[56px_minmax(0,1fr)_120px_72px_96px_56px_304px]",
    rowMinHeight: "desktop:min-h-[88px]",
    arabicName: "text-2xl tablet:text-[28px]",
  },

  footer: {
    grid: "grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]",
  },

  notFound: {
    column: "max-w-[720px]",
  },

  tafseerPage: {
    column: "max-w-[820px]",
  },

  reader: {
    layout: "grid-cols-1 desktop:grid-cols-[minmax(0,1fr)_360px] desktop:grid-rows-[auto_1fr]",
    page: "px-4 pt-4 pb-3 tablet:px-6 tablet:pt-6 tablet:pb-5 desktop:px-10 desktop:pt-7 desktop:pb-6",
    ayahArabic: "text-[30px] tablet:text-4xl desktop:text-[42px]",
    flowArabic: "text-[30px] tablet:text-[34px] desktop:text-[40px]",
    translation: "text-[15px] tablet:text-base",
    bannerTitle: "text-2xl px-6 tablet:text-[30px] tablet:px-10",
    micButton: "size-14 desktop:size-16",
  },
} as const;
