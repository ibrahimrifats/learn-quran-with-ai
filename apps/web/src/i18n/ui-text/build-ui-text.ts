import type en from "@/i18n/messages/en.json";

import { format, formatPlural, type PluralForms } from "./format";

/**
 * The shape every `src/i18n/messages/{code}.json` follows. `en.json` is the
 * source of truth: add a key there first, then translate it.
 */
export type Messages = typeof en;

/**
 * Turns plain JSON messages into the object components use, e.g.
 * `text.surahs.found(3)`. Messages with placeholders become functions here,
 * so components never deal with formatting, and the JSON stays data that
 * can be sent from the server to the browser.
 *
 * Pure and small: safe to run on the server and in the browser.
 */
export function buildUiText(messages: Messages, locale: string) {
  const m = messages;
  const plural = (forms: PluralForms, count: number) => formatPlural(locale, forms, count);

  return {
    ...m,

    language: {
      ...m.language,
      change: (name: string) => format(m.language.change, { name }),
    },

    home: {
      ...m.home,
      position: (surah: string, ayah: number) => format(m.home.position, { surah, ayah }),
      progress: (ayah: number, total: number) => format(m.home.progress, { ayah, total }),
      allSurahsSummary: (total: number, meccan: number, medinan: number) =>
        format(m.home.allSurahsSummary, { total, meccan, medinan }),
    },

    practice: {
      ...m.practice,
      quickStart: (surah: string) => format(m.practice.quickStart, { surah }),
    },

    saved: {
      ...m.saved,
      remove: (ref: string) => format(m.saved.remove, { ref }),
      count: (count: number) => format(m.saved.count, { count }),
    },

    dashboard: {
      ...m.dashboard,
      goalOf: (goal: string) => format(m.dashboard.goalOf, { goal }),
      goalLabel: (done: string, goal: string) => format(m.dashboard.goalLabel, { done, goal }),
      days: (count: number) => plural(m.dashboard.days, count),
      calendarSummary: (count: number, weeks: number) => formatPlural(locale, m.dashboard.calendarSummary, count, { weeks }),
    },

    search: {
      ...m.search,
      removeRecent: (query: string) => format(m.search.removeRecent, { query }),
      sectionSurahs: (count: number) => format(m.search.sectionSurahs, { count }),
      showAll: (count: number) => format(m.search.showAll, { count }),
      juzTitle: (number: number) => format(m.search.juzTitle, { number }),
      juzRange: (start: string, end: string) => format(m.search.juzRange, { start, end }),
      firstAyahOf: (surah: string) => format(m.search.firstAyahOf, { surah }),
      ayahHintTitle: (example: string) => format(m.search.ayahHintTitle, { example }),
      noResultsTitle: (query: string) => format(m.search.noResultsTitle, { query }),
      results: (count: number) => plural(m.search.results, count),
      // tipBody stays a template: the examples are rendered in bold by the component.
    },

    surahs: {
      ...m.surahs,
      startReadingLabel: (name: string) => format(m.surahs.startReadingLabel, { name }),
      readWithAiLabel: (name: string) => format(m.surahs.readWithAiLabel, { name }),
      found: (count: number) => plural(m.surahs.found, count),
      showing: (shown: number, total: number) => format(m.surahs.showing, { shown, total }),
      showMore: (count: number) => plural(m.surahs.showMore, count),
    },

    mushaf: {
      ...m.mushaf,
      pageOf: (page: number, total: number) => format(m.mushaf.pageOf, { page, total }),
      juz: (juz: number) => format(m.mushaf.juz, { juz }),
      source: (source: string) => format(m.mushaf.source, { source }),
      title: (mushaf: string, page: number) => format(m.mushaf.title, { mushaf, page }),
    },

    footer: {
      ...m.footer,
      copyright: (year: number) => format(m.footer.copyright, { year }),
    },

    reader: {
      ...m.reader,
      subtitle: (meaning: string, ayat: number, place: string, juz: number) =>
        format(m.reader.subtitle, { meaning, ayat, place, juz }),
      peekLabel: (ref: string) => format(m.reader.peekLabel, { ref }),
      playAyah: (ref: string) => format(m.reader.playAyah, { ref }),
      stopAyah: (ref: string) => format(m.reader.stopAyah, { ref }),
      ayahOptions: (ref: string) => format(m.reader.ayahOptions, { ref }),
      grammarLabel: (ref: string) => format(m.reader.grammarLabel, { ref }),
      tadabburLabel: (ref: string) => format(m.reader.tadabburLabel, { ref }),
      translationCredit: (source: string) => format(m.reader.translationCredit, { source }),
    },

    mic: {
      ...m.mic,
      /** A finished take keeps its statistics until Start over, which the mic button no longer does. */
      finishedTapReload: (accuracy: number) => format(m.mic.finishedTapReload, { accuracy }),
      /** The title while the model downloads: `step` rotates through the waiting messages. */
      preparingTitle: (step = 0) => m.mic.preparingTips[step % m.mic.preparingTips.length] ?? m.mic.preparing,
      /** The line under it: what the download is for, and how far it has got. */
      preparingDetail: (percent: number | null) =>
        format(m.mic.preparingDownloading, { percent: Math.min(100, percent ?? 0) }),
    },

    report: {
      ...m.report,
      progress: (done: number, total: number) => format(m.report.progress, { done, total }),
      speed: (pace: string) => format(m.report.speed, { pace }),
      hearAyah: (ref: string) => format(m.report.hearAyah, { ref }),
      ayah: (ref: string) => format(m.report.ayah, { ref }),
      lineStatus: {
        ...m.report.lineStatus,
        wrong: (count: number) => plural(m.report.lineStatus.wrong, count),
        skipped: (count: number) => plural(m.report.lineStatus.skipped, count),
      },
    },

    settings: {
      ...m.settings,
      arabicFontSize: (size: number) => format(m.settings.arabicFontSize, { size }),
      translationFontSize: (size: number) => format(m.settings.translationFontSize, { size }),
    },

    downloads: {
      ...m.downloads,
      quran: (language: string) => format(m.downloads.quran, { language }),
      quranProgress: (done: number, total: number) => format(m.downloads.quranProgress, { done, total }),
      audioBody: (size: string) => format(m.downloads.audioBody, { size }),
      audioDownloadedCount: (count: number) => format(m.downloads.audioDownloadedCount, { count }),
      about: (size: string) => format(m.downloads.about, { size }),
      downloading: (percent: number) => format(m.downloads.downloading, { percent }),
      partly: (percent: number) => format(m.downloads.partly, { percent }),
      storageUsed: (used: string, quota: string) => format(m.downloads.storageUsed, { used, quota }),
      deleteTafseerBody: (size: string) => format(m.downloads.deleteTafseerBody, { size }),
      deleteAudioBody: (size: string) => format(m.downloads.deleteAudioBody, { size }),
      downloadAllBody: (size: string) => format(m.downloads.downloadAllBody, { size }),
      languagePromptTitle: (language: string) => format(m.downloads.languagePromptTitle, { language }),
    },

    privacy: {
      ...m.privacy,
      updated: (date: string) => format(m.privacy.updated, { date }),
    },

    auth: {
      ...m.auth,
      accountLabel: (name: string) => format(m.auth.accountLabel, { name }),
      signedInAs: (email: string) => format(m.auth.signedInAs, { email }),
    },

    tafseer: {
      ...m.tafseer,
      open: (ref: string) => format(m.tafseer.open, { ref }),
      source: (name: string) => format(m.tafseer.source, { name }),
      pageTitle: (surah: string, ref: string) => format(m.tafseer.pageTitle, { surah, ref }),
      backToSurah: (surah: string) => format(m.tafseer.backToSurah, { surah }),
      ayahHeading: (surah: string, ref: string) => format(m.tafseer.ayahHeading, { surah, ref }),
      comingSoonInTitle: (language: string) => format(m.tafseer.comingSoonInTitle, { language }),
      availableIn: (languages: string) => format(m.tafseer.availableIn, { languages }),
      readIn: (language: string) => format(m.tafseer.readIn, { language }),
      translateHint: (language: string) => format(m.tafseer.translateHint, { language }),
    },

    feedback: {
      ...m.feedback,
      starLabel: (count: number) => format(m.feedback.starLabel, { count }),
      characters: (count: number, max: number) => format(m.feedback.characters, { count, max }),
    },

    seo: {
      ...m.seo,
      surahTitle: (name: string, meaning: string) => format(m.seo.surahTitle, { name, meaning }),
      surahDescription: (name: string, meaning: string, count: number, place: string) =>
        format(m.seo.surahDescription, { name, meaning, count, place }),
    },
  };
}

export type UiText = ReturnType<typeof buildUiText>;
