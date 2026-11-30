const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export const en = {
  brand: {
    name: "Noor",
    tagline: "Read. Understand. Practice with AI.",
    homeLabel: "Noor home",
    description:
      "Read the Quran, understand it, and practice with AI. Free for everyone.",
  },

  offline: {
    title: "You're offline.",
    home: "Reading still works. AI practice needs internet.",
    reader: "Reading still works. Read with AI and Memorize need internet.",
  },

  nav: {
    home: "Home",
    blog: "Blog",
    logIn: "Log in",
    menu: "Menu",
    install: "Install",
    installLabel: "Install app",
    mainLabel: "Main",
  },

  install: {
    title: "Install Noor",
    body: "Add Noor to your device to open it like an app and keep reading when you have no signal.",
    action: "Install app",
    iosTitle: "On iPhone or iPad:",
    iosSteps: "tap Share, then Add to Home Screen.",
    dismiss: "Not now",
  },

  language: {
    label: "Language",
    change: (name: string) => `Change language, ${name}`,
    search: "Search languages",
    empty: "No language found",
  },

  hero: {
    titleLine1: "Read the Quran.",
    titleLine2: "Practice with AI.",
    subtitle:
      "Search any surah, read at your own pace, or practice with an AI companion. Free for everyone.",
    searchLabel: "Search surahs",
    searchPlaceholder: "Search by name, meaning or number",
    searchAction: "Search",
    practiceAction: "Practice with AI",
    freeBadge: "FREE",
    browseAction: "Browse surahs",
    stats: [
      { value: "114", label: "surahs" },
      { value: "6,236", label: "ayat" },
      { value: "30", label: "juz" },
    ],
  },

  surahs: {
    title: "Surahs",
    filterLabel: "Filter by place of revelation",
    filters: { all: "All", meccan: "Meccan", medinan: "Medinan" },
    columns: { number: "#", surah: "Surah", ayat: "Ayat", revealed: "Revealed", juz: "Juz" },
    ayatUnit: "ayat",
    juzPrefix: "Juz",
    startReading: "Start reading",
    readWithAi: "Read with AI",
    startReadingLabel: (name: string) => `Start reading ${name}`,
    readWithAiLabel: (name: string) => `Read ${name} with AI`,
    emptyTitle: "No surah found",
    emptyBody: "Try a different spelling, or search by number or meaning.",
    found: (count: number) => `${plural(count, "surah", "surahs")} found`,
    showing: (shown: number, total: number) => `Showing ${shown} of ${total} surahs`,
    showMore: (count: number) => `Show ${count} more surahs`,
  },

  footer: {
    explore: "Explore",
    practice: "Practice",
    company: "Company",
    allSurahs: "All surahs",
    about: "About",
    contact: "Contact",
    privacy: "Privacy",
    terms: "Terms",
    copyright: (year: number) => `© ${year} Noor. All rights reserved.`,
    madeFor: "Made for readers around the world.",
  },

  reader: {
    back: "Back to all surahs",
    previousSurah: "Previous surah",
    nextSurah: "Next surah",
    searchInSurah: "Search in surah",
    bookmarks: "Bookmarks",
    settings: "Settings",
    subtitle: (meaning: string, ayat: number, place: string, juz: number) =>
      `${meaning} · ${ayat} ayat · ${place} · Juz ${juz}`,
    modeLabel: "Reading mode",
    viewLabel: "Display",
    modes: { read: "Read", ai: "Read with AI", memorize: "Memorize" },
    views: { list: "Arabic + English", flow: "Arabic only" },
    hints: {
      read: "Read at your own pace. Turn on the mic and the page follows your voice.",
      ai: "Read aloud. AI marks every word as correct, wrong or skipped.",
      memorize:
        "Ayat are hidden. Each word appears as you recite it. Use Peek if you get stuck.",
    },
    legendLabel: "Word status",
    legend: {
      correct: (count: number) => `Correct ${count}`,
      wrong: (count: number) => `Wrong ${count}`,
      skipped: (count: number) => `Skipped ${count}`,
    },
    peek: "Peek",
    hide: "Hide",
    peekLabel: (ref: string) => `Peek at ayah ${ref}`,
    ayahOptions: (ref: string) => `Ayah ${ref} options`,
    translationCredit: (source: string) => `English translation: ${source}`,
  },

  mic: {
    dockLabel: "Voice practice",
    titles: {
      read: ["Follow along", "The page follows your voice"],
      ai: ["Read with AI", "Read aloud. AI checks every word"],
      memorize: ["Recite from memory", "Each word appears as you say it"],
    },
    listening: "Listening…",
    listeningSub: "Read aloud at your pace",
    finished: "Finished",
    finishedRead: "You reached the end",
    finishedAccuracy: (accuracy: number) => `Accuracy ${accuracy}%. Tap to try again`,
    start: "Start reading with the microphone",
    stop: "Stop reading",
    startOver: "Start over",
    peekAll: "Peek all ayat",
    hideAll: "Hide all ayat",
    progress: "Progress",
    askTitle: "Allow microphone access",
    askBody:
      "Noor listens only while the mic button is on. It follows your reading and checks each word.",
    askDismiss: "Not now",
    askAllow: "Allow microphone",
    askDialogLabel: "Microphone access",
    deniedTitle: "Microphone is blocked",
    deniedBody: "Noor can't hear you yet. Turn the microphone back on, then try again.",
    deniedSteps: [
      "Open your browser or phone settings.",
      "Go to Site settings, then Microphone.",
      "Choose Allow for Noor.",
    ],
    deniedClose: "Close",
    deniedRetry: "Try again",
    deniedDialogLabel: "Microphone blocked",
    preparing: "Getting the AI ready…",
    preparingDetail: (percent: number | null) =>
      percent === null || percent >= 100
        ? "Opening the model on this device"
        : `Downloading once, then it works offline · ${percent}%`,
    preparingProgress: "AI model download",
    retry: "Tap the mic to try again",
    errors: {
      not_configured: "The recitation check isn't set up yet",
      needs_connection: "Connect to the internet to download the AI model",
      unsupported: "This browser can't run the recitation check",
      storage_full: "Not enough storage on this device for the AI model",
      microphone_unavailable: "No microphone found on this device",
      microphone_denied: "Microphone is blocked",
      failed: "The recitation check stopped unexpectedly",
    },
    disclaimer: "Automatic feedback can be wrong. When in doubt, check with a teacher.",
  },

  report: {
    title: "Session report",
    progress: (done: number, total: number) => `${done} of ${total} words`,
    pronunciation: "Pronunciation",
    pronunciationNotes: {
      notStarted: "Start reading to see how clearly you pronounce each word.",
      readMode: "Switch to Read with AI to check your pronunciation.",
      excellent: "Excellent. Your pronunciation is clear.",
      good: "Good. A few words need another try.",
      practice: "Keep practising the words marked in red.",
    },
    wpmUnit: "wpm",
    speed: (pace: string) => `Speaking speed · ${pace}`,
    pace: { notStarted: "not started", slow: "slow", steady: "steady", fast: "fast" },
    totalTime: "Total time",
    correctWords: "Correct words",
    wrongWords: "Wrong words",
    skippedWords: "Skipped words",
    audioTitle: "Hear your voice",
    audioReady: "Your recording is ready. Play the whole reading or any single line.",
    audioEmpty: "Read a few words and your recording appears here.",
    audioViewLabel: "Audio view",
    audioTabs: { full: "Complete audio", lines: "Line by line" },
    playFull: "Play your complete recording",
    pauseFull: "Pause your recording",
    hearAyah: (ref: string) => `Hear ayah ${ref}`,
    ayah: (ref: string) => `Ayah ${ref}`,
    lineStatus: {
      notRead: "Not read yet",
      inProgress: "In progress",
      recorded: "Recorded",
      perfect: "Perfect",
      wrong: (count: number) => plural(count, "wrong word", "wrong words"),
      skipped: (count: number) => plural(count, "skipped word", "skipped words"),
    },
  },

  tafseer: {
    title: "Tafseer",
    open: (ref: string) => `Open tafseer for ayah ${ref}`,
    close: "Close tafseer",
    openFullPage: "Open full page",
    source: (name: string) => `Source: ${name}`,
    comingSoonTitle: "Tafseer coming soon",
    comingSoonBody: "We're adding tafseer for this ayah. Check back soon, insha'Allah.",
    pageTitle: (surah: string, ref: string) => `${surah} ${ref} · Tafseer`,
    backToSurah: (surah: string) => `Back to ${surah}`,
    previousAyah: "Previous ayah",
    nextAyah: "Next ayah",
    ayahHeading: (surah: string, ref: string) => `${surah} · Ayah ${ref}`,
    readFullSurah: "Read the full surah",
  },

  notFound: {
    title: "Page not found",
    body: "The page you're looking for doesn't exist or has moved. Go back, or start again from home.",
    surahTitle: "Surah not found",
    surahBody: "This surah isn't available yet. Pick another one from the list.",
    back: "Go back",
    home: "Home",
    browseSurahs: "Browse surahs",
  },
};

export type UiText = typeof en;
