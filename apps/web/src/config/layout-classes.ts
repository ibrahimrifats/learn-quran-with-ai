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

  // Home hero over the looping video.
  hero: {
    content: "pt-10 pb-16 tablet:pt-16",
    title: "max-w-[820px] text-[clamp(38px,6vw,68px)]",
    subtitle: "max-w-[560px]",
    // The hero buttons are hidden on phones and shown from tablet up.
    actions: "mt-7 hidden flex-wrap justify-center gap-3 tablet:flex",
  },

  // Home page. The installed app on phones and tablets opens straight to the
  // surah list: no hero, and the navbar shown on its own instead.
  home: {
    heroWrap: "standalone:max-desktop:hidden",
    appHeader: "hidden standalone:max-desktop:block",
  },

  // Continue reading (design): one DOM, three layouts by grid areas.
  //   phone:   icon · title · Arabic / progress / two full-width buttons
  //   tablet:  icon · title · Arabic / progress · buttons
  //   desktop: one 112px row: icon · title · progress · Arabic · buttons
  continueReading: {
    card: "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-[18px] rounded-[26px] p-[18px] [grid-template-areas:'icon_text_arabic'_'progress_progress_progress'_'actions_actions_actions'] tablet:gap-x-3.5 tablet:gap-y-3.5 tablet:rounded-[28px] tablet:px-6 tablet:py-[22px] tablet:[grid-template-areas:'icon_text_arabic'_'progress_progress_actions'] desktop:min-h-28 desktop:grid-cols-[auto_minmax(0,300px)_minmax(0,1fr)_auto_auto] desktop:gap-x-5 desktop:py-4 desktop:[grid-template-areas:'icon_text_progress_arabic_actions']",
    icon: "size-11 rounded-[13px] tablet:size-[52px] tablet:rounded-2xl desktop:size-14 desktop:rounded-[17px]",
    iconGlyph: "size-[22px] tablet:size-[26px] desktop:size-7",
    title: "text-[21px] tablet:text-2xl",
    arabic: "text-[34px] tablet:text-[40px] desktop:px-2 desktop:text-[42px]",
    actions: "flex gap-2.5 [&>*]:flex-1 tablet:[&>*]:flex-none",
  },

  // Search (design): phones open a full-screen sheet with Cancel; tablet and
  // desktop open a pastel dropdown under the box. Desktop puts "Go to ayah"
  // in a second column.
  search: {
    sheetOpen: "max-tablet:fixed max-tablet:inset-0 max-tablet:z-50 max-tablet:overflow-y-auto max-tablet:overscroll-contain max-tablet:bg-bg max-tablet:px-4 max-tablet:pt-[max(18px,env(safe-area-inset-top))] max-tablet:pb-10",
    panel: "max-tablet:mt-3.5 tablet:pastel-surface tablet:absolute tablet:inset-x-0 tablet:top-full tablet:z-40 tablet:mt-2.5 tablet:max-h-[min(70vh,640px)] tablet:overflow-y-auto tablet:overscroll-contain tablet:rounded-3xl tablet:p-2.5 tablet:shadow-(--elevation)",
    columns: "desktop:grid desktop:grid-cols-2 desktop:items-start desktop:gap-2.5",
  },

  // My dashboard: stacked on phones; today and the week side by side from tablet up.
  dashboard: {
    topRow: "grid gap-3 tablet:grid-cols-2",
    tiles: "grid grid-cols-2 gap-3 tablet:grid-cols-4",
    card: "rounded-2xl bg-surface p-4",
  },

  // Community leaderboard: single centred column across all devices.
  leaderboard: {
    container: "mx-auto w-full max-w-[720px] px-4 py-8 tablet:px-6 tablet:py-12",
    grid: "flex flex-col gap-10",
    card: "p-0",
  },

  // App screens (design): 16px phone margins; a centred 720px column from tablet up.
  appPage: "mx-auto w-full max-w-[720px] px-4 tablet:px-7",
  // Surah list pages: wider on desktop so the 3 desktop columns have room.
  listPage: "mx-auto w-full max-w-[720px] px-4 tablet:px-7 desktop:max-w-[1180px]",
  // Tools with a gallery and a side panel (verse cards): wide on every screen.
  toolPage: "mx-auto w-full max-w-[1360px] px-4 tablet:px-7",
  // iOS large title: 34px on phones, 40px on iPad and up.
  largeTitle: "text-[34px] leading-tight font-bold tracking-[-0.02em] tablet:text-[40px]",

  popover: {
    installDialog: "w-[min(420px,calc(100vw-32px))]",
    confirmDialog: "w-[min(400px,calc(100vw-32px))]",
    language: "w-[min(320px,calc(100vw-32px))]",
    account: "w-[min(280px,calc(100vw-32px))]",
  },

  auth: {
    card: "w-full max-w-[420px]",
  },

  content: {
    // Readable line length for long text (FAQ, privacy policy).
    column: "max-w-[720px]",
  },

  // Centred on phones, bottom-right (bottom-left in RTL) from tablet up.
  // Fixed height, never taller than the screen: the fields scroll inside,
  // the submit button stays pinned at the bottom.
  feedbackPopup: {
    card: "inset-x-3 bottom-3 mx-auto h-[min(720px,calc(100dvh-1.5rem))] max-w-[440px] tablet:inset-x-auto tablet:end-6 tablet:bottom-6 tablet:mx-0 tablet:h-[min(720px,calc(100dvh-3rem))] tablet:w-[420px]",
  },

  // Same corner as the feedback card: centred on phones, bottom-end from tablet up.
  updateToast: {
    card: "inset-x-4 mx-auto max-w-[400px] tablet:inset-x-auto tablet:end-6 tablet:mx-0 tablet:w-[380px]",
  },

  // Same corner and fixed-height rule as the feedback popup.
  profilePrompt: {
    card: "inset-x-3 bottom-3 mx-auto h-[min(620px,calc(100dvh-1.5rem))] max-w-[420px] tablet:inset-x-auto tablet:end-6 tablet:bottom-6 tablet:mx-0 tablet:h-[min(620px,calc(100dvh-3rem))] tablet:w-[380px]",
  },

  // Phones: one grouped list. Tablet: a 2-column grid of cards (iPad design).
  // Desktop: 3 columns.
  surahList: {
    container: "overflow-hidden rounded-2xl bg-surface tablet:grid tablet:grid-cols-2 tablet:gap-3 tablet:overflow-visible tablet:rounded-none tablet:bg-transparent desktop:grid-cols-3",
    row: "min-h-16 border-t border-line first:border-t-0 tablet:min-h-[68px] tablet:rounded-[18px] tablet:border-t-0 tablet:bg-surface",
  },

  footer: {
    grid: "grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]",
  },

  notFound: {
    column: "max-w-[720px]",
  },

  reader: {
    // Tablet+: surah list beside the reader (iPad design: 268px, 300px when wide).
    // The list is sticky and scrolls on its own.
    shell: "tablet:grid tablet:grid-cols-[268px_minmax(0,1fr)] desktop:grid-cols-[300px_minmax(0,1fr)]",
    sidebar: "sticky top-0 h-dvh border-e border-line max-tablet:hidden",
    // The reading column is centred and at most 720px (design), with the
    // session panel beside it on wide screens.
    column: "mx-auto w-full max-w-[720px] px-4 @min-[860px]:max-w-[1100px] tablet:px-6",
    // Container queries (@container on the parent): the ayat + session panel
    // go side by side when the reading area itself is wide enough, not the
    // screen. With the sidebar taking 240px, a viewport check would cram them.
    layout: "grid-cols-1 @min-[860px]:grid-cols-[minmax(0,1fr)_340px] @min-[860px]:grid-rows-[auto_1fr]",
    ayahColumn: "@min-[860px]:col-start-1 @min-[860px]:row-span-2 @min-[860px]:row-start-1",
    // Narrow: the report opens from the mic bar's statistics button instead.
    reportColumn: "@max-[860px]:hidden @min-[860px]:col-start-2 @min-[860px]:row-start-1",
    // The Quran text sits on the page itself: no card, so no inner side padding.
    page: "pt-2 pb-3 tablet:pb-5",
    // Line height is generous because harakat and waqf marks rise above and
    // below the letters: at 2.1 wrapped lines of one ayah touched each other.
    // Default sizes per screen: phone 24/14, tablet 28/15, desktop 32/16
    // (Arabic/translation). Keep in step with DEFAULT_FONT_SIZES in reader-settings.ts.
    ayahArabic: "text-[24px] leading-[2.6] tablet:text-[28px] desktop:text-[32px]",
    flowArabic: "text-[24px] leading-[2.7] tablet:text-[28px] desktop:text-[32px]",
    // A clear gap below the Arabic: its tall line box still lets descending harakat crowd the translation.
    translation: "mt-5 text-[14px] tablet:mt-6 tablet:text-[15px] desktop:text-base",
    // Under the Arabic, before the translation; smaller so the Arabic stays the focus.
    transliteration: "mt-3 text-[13px] tablet:text-[14px] desktop:text-[15px]",
    // A word's meaning under it: fixed small size (not the Arabic's) and a
    // width cap, so a long English meaning wraps instead of pushing words apart.
    wordGloss: "mt-0.5 mb-2 max-w-[9rem] font-sans text-[11px] leading-tight text-muted text-center whitespace-normal tablet:text-[12px]",
    // The ornate surah name. The drawing is 56px tall; from tablet up the same
    // drawing is shown 1.25× larger (80% × 1.25 = the full width).
    surahFrame: "h-14 tablet:h-[70px]",
    surahFrameDrawing: "w-full origin-top-left tablet:w-4/5 tablet:scale-125",
    // Raised a little: the Quran font sets its letters low in the line.
    bannerTitle: "-top-[0.2em] text-[22px] leading-none tablet:text-[28px]",
    // Quiet actions in one row under the translation (Play, Tafseer, Grammar, ⋮).
    ayahAction: "inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted no-underline transition-colors duration-200 hover:glass-hover hover:text-text",
    // "Read again" after a mistake: the same pill, tinted so it reads as the next step.
    readAgain: "bg-accent/10 font-semibold text-accent hover:bg-accent/15 hover:text-accent",
  },
} as const;
