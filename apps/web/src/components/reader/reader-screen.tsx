"use client";

import dynamic from "next/dynamic";
import { X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { useLastRead } from "@/hooks/use-on-device-reading";
import { useUiText } from "@/i18n/ui-text/client";
import { createPronunciationEngine } from "@/lib/pronunciation/create-pronunciation-engine";
import { isReaderMode, type ReaderMode } from "@/lib/reader/reader-types";
import { translationForLocale, wordByWordForLocale } from "@/lib/reader/reader-settings";
import { splitAyahWords } from "@/lib/reader/session-stats";
import { ayahClips, fullTakeSegments, type PlaybackSegment } from "@/lib/reader/take-clips";
import { cn } from "@/lib/utils";
import type { PronunciationEngine } from "@/types/pronunciation";
import type { SurahDetail } from "@/types/quran";

import { AyahAudioProvider, useAyahAudio } from "./audio/ayah-audio-context";
import { AyahList } from "./ayah-list";
import { useActivityTracker } from "./hooks/use-activity-tracker";
import { useFollowRecitation } from "./hooks/use-follow-recitation";
import { useReaderSession } from "./hooks/use-reader-session";
import { useRecordingPlayback, type PlaybackTarget } from "./hooks/use-recording-playback";
import { useTakeRecorder } from "./hooks/use-take-recorder";
import { useLastReadTracker } from "./hooks/use-last-read-tracker";
import { useProgressiveAyat } from "./hooks/use-progressive-ayat";
import { useSurahTafseer } from "./hooks/use-surah-tafseer";
import { useArabicScript } from "./hooks/use-arabic-script";
import { useTranslatedSurah } from "./hooks/use-translated-surah";
import { useWordData } from "./hooks/use-word-data";
import { ReaderControls } from "./reader-controls";
import { ReaderTopBar } from "./reader-top-bar";
import { SessionReport } from "./session-report/session-report";
import { useReaderSettings } from "./settings/reader-settings-context";
import { SurahSidebar, type SidebarSurah } from "./surah-sidebar";

// Hidden until the reader opens them (or picks a practice mode), so their
// code is downloaded then, not with the page: less JavaScript to parse
// before the ayat become interactive.
const SettingsSheet = dynamic(() => import("./settings/settings-sheet").then((module) => module.SettingsSheet), { ssr: false });
const loadStatsSheet = () => import("./session-report/stats-sheet");
const StatsSheet = dynamic(() => loadStatsSheet().then((module) => module.StatsSheet), { ssr: false });
const TafseerSheet = dynamic(() => import("./tafseer-sheet").then((module) => module.TafseerSheet), { ssr: false });
const MicDock = dynamic(() => import("./mic-dock").then((module) => module.MicDock), { ssr: false });

/** True from the first time `value` is true: a sheet stays mounted after closing, so it can animate out. */
function useHasBeenTrue(value: boolean) {
  const [latched, setLatched] = useState(value);
  if (value && !latched) setLatched(true);
  return latched || value;
}

interface ReaderScreenProps {
  surah: SurahDetail;
  /** The ayat in IndoPak script, sent where that is the language's default (else fetched if chosen). */
  indopakWords: string[][] | null;
  /** Languages with tafseer other than the visitor's, offered when theirs has none. */
  otherTafseerLanguages: string[];
  previousSlug: string | null;
  nextSlug: string | null;
  surahList: SidebarSurah[];
  engine?: PronunciationEngine;
}

export function ReaderScreen(props: ReaderScreenProps) {
  return (
    <AyahAudioProvider>
      <ReaderLayout {...props} />
    </AyahAudioProvider>
  );
}

function ReaderLayout({ surah, indopakWords, otherTafseerLanguages, previousSlug, nextSlug, surahList, engine }: ReaderScreenProps) {
  const locale = useCurrentLocale();
  const { settings, update } = useReaderSettings();
  // The chosen translation for this interface language, if it differs from the cached default (loaded from the CDN).
  const displaySurah = useTranslatedSurah(surah, translationForLocale(settings, locale));
  const script = useArabicScript(surah.number, indopakWords, settings.arabicScript);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  const [tafseerAyahIndex, setTafseerAyahIndex] = useState<number | null>(null);

  const isTafseerOpen = tafseerAyahIndex !== null;
  const surahTafseer = useSurahTafseer(locale, surah.slug, settings.tafseerSourceId, isTafseerOpen);

  const hasOpenedSettings = useHasBeenTrue(isSettingsOpen);
  const hasOpenedStats = useHasBeenTrue(isStatsOpen);
  const hasOpenedTafseer = useHasBeenTrue(isTafseerOpen);

  const selectedAyah = tafseerAyahIndex === null ? null : (displaySurah.ayat[tafseerAyahIndex] ?? null);

  const [defaultEngine] = useState(createPronunciationEngine);
  const activeEngine = engine ?? defaultEngine;

  const ayatWords = useMemo(() => splitAyahWords(surah.ayat), [surah.ayat]);
  const ayahWordCounts = useMemo(() => ayatWords.map((words) => words.length), [ayatWords]);
  const ayahNumbers = useMemo(() => surah.ayat.map((ayah) => ayah.number), [surah.ayat]);
  const wordData = useWordData({
    surahNumber: surah.number,
    ayahNumbers,
    showTransliteration: settings.showTransliteration,
    showWordByWord: settings.showWordByWord,
    glossLanguage: wordByWordForLocale(settings, locale),
  });

  const recorder = useTakeRecorder();

  // Read through a ref so the player's callback stays stable while clips change.
  const segmentsRef = useRef<{ full: PlaybackSegment[]; clips: Map<number, PlaybackSegment> }>({
    full: [],
    clips: new Map(),
  });

  const getPlaybackSegments = useCallback((target: PlaybackTarget) => {
    const { full, clips } = segmentsRef.current;
    if (target === "full") return full;

    const clip = clips.get(target);
    return clip ? [clip] : [];
  }, []);

  const playback = useRecordingPlayback(getPlaybackSegments);

  const session = useReaderSession({
    surahNumber: surah.number,
    ayahNumbers,
    ayatWords,
    engine: activeEngine,
    initialMode: "read",
    onListeningStart: playback.stop,
  });

  const fullSegments = useMemo(() => fullTakeSegments(recorder.recordings), [recorder.recordings]);
  const clips = useMemo(() => ayahClips(session.results, recorder.recordings), [session.results, recorder.recordings]);

  useEffect(() => {
    segmentsRef.current = { full: fullSegments, clips };
  }, [fullSegments, clips]);

  // The recorder follows the take. Stop runs before clear, so Start over
  // throws the stopping recording away instead of keeping it.
  const { start: startRecording, stop: stopRecording, clear: clearRecordings } = recorder;
  const hasNoResults = session.results.length === 0;

  useEffect(() => {
    if (session.isListening) void startRecording();
    else stopRecording();
  }, [session.isListening, startRecording, stopRecording]);

  useEffect(() => {
    if (hasNoResults) {
      playback.stop();
      clearRecordings();
    }
    // playback.stop is stable; listing `playback` would rerun this every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasNoResults, clearRecordings]);

  const { setMode } = session;

  const renderedCount = useProgressiveAyat(surah.ayat.length);
  // In the mic modes the recitation saves the position (use-reader-session),
  // so dwell time on screen doesn't move it back.
  useLastReadTracker(surah.number, renderedCount, ayahWordCounts, settings.arabicFontSize, session.mode === "read");

  // Quiet "Continue from X:Y?" banner when reopening a surah past ayah 1 without a hash.
  const readerText = useUiText().reader;
  const lastRead = useLastRead();
  const [dismissedContinue, setDismissedContinue] = useState(false);
  const showContinueBanner =
    !dismissedContinue &&
    lastRead?.surah === surah.number &&
    lastRead.ayah > 1 &&
    lastRead.ayah <= surah.ayat.length &&
    (typeof window === "undefined" || !window.location.hash.startsWith("#ayah-"));

  // Listening to a recitation or reciting counts as active even without touching the screen.
  const ayahAudio = useAyahAudio();
  const isListening = session.isListening;
  useActivityTracker(surah.number, session.mode, () => isListening || ayahAudio.playback.get().status === "playing");
  // The page follows the recitation line by line; a manual scroll pauses it briefly.
  useFollowRecitation(isListening, session.currentWord);

  // Phones: in Read with AI and Memorize the mic bar takes the tab bar's place (globals.css).
  const isPractising = session.mode !== "read";
  useEffect(() => {
    document.documentElement.toggleAttribute("data-reader-practising", isPractising);
    return () => document.documentElement.removeAttribute("data-reader-practising");
  }, [isPractising]);

  // ?mode=ai links ("Read with AI") and ?listen=<ayah> ("Listen to today's
  // recitation") are read here, not on the server, so the page HTML stays
  // the same for every URL variant and stays cacheable.
  const autoListenDoneRef = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("mode");
    if (isReaderMode(requested) && requested !== "read") setMode(requested);

    const listenRaw = params.get("listen");
    if (listenRaw && !autoListenDoneRef.current) {
      const listenAyah = Number(listenRaw);
      if (Number.isInteger(listenAyah) && listenAyah >= 1 && listenAyah <= surah.ayat.length) {
        autoListenDoneRef.current = true;
        ayahAudio.toggle(surah.number, listenAyah);
      }
      const url = new URL(window.location.href);
      url.searchParams.delete("listen");
      window.history.replaceState(window.history.state, "", url);
    }
  }, [setMode, ayahAudio, surah.number, surah.ayat.length]);

  // A tab change is written back to ?mode=, so a refresh (or a shared link)
  // opens the same tab. replaceState, not a push: Back leaves the surah
  // instead of stepping through tabs. Next.js keeps its router in sync with it.
  const changeMode = useCallback(
    (nextMode: ReaderMode) => {
      setMode(nextMode);
      const url = new URL(window.location.href);
      if (nextMode === "read") url.searchParams.delete("mode");
      else url.searchParams.set("mode", nextMode);
      window.history.replaceState(window.history.state, "", url);
    },
    [setMode],
  );

  const isChecking = session.mode !== "read";

  // The session report only means something with the mic (Read with AI,
  // Memorize), so plain reading shows the ayat alone in one column.
  const isReading = session.mode === "read";

  // The statistics button appears with the mic bar: fetch its sheet's code
  // then, so the first tap slides the sheet in at once instead of waiting.
  useEffect(() => {
    if (!isReading) void loadStatsSheet();
  }, [isReading]);

  // A take that starts closes the statistics: they wait until it ends.
  // Adjusted during render (React's pattern for state derived from a change).
  const [wasListening, setWasListening] = useState(session.isListening);
  if (session.isListening !== wasListening) {
    setWasListening(session.isListening);
    if (session.isListening && isStatsOpen) setIsStatsOpen(false);
  }

  // The same report beside the ayat (wide) and in the statistics sheet (narrow).
  const reportProps = {
    surahNumber: surah.number,
    stats: session.stats,
    isChecking,
    // Read mode has no take to wait for; it reports as the reader goes.
    isLocked: isChecking && session.isListening,
    playback,
    recording: { fullSegments, clips, isUnavailable: recorder.isUnavailable },
    onStartOver: session.reset,
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className={cn("reader-shell", layoutClasses.reader.shell)}>
        <SurahSidebar surahs={surahList} currentNumber={surah.number} />

        <div className="@container min-w-0">
         <div className={layoutClasses.reader.column}>
          <ReaderTopBar
            surah={displaySurah}
            previousSlug={previousSlug}
            nextSlug={nextSlug}
            onOpenSettings={() => setIsSettingsOpen(true)}
            isSurahListVisible={settings.showSurahList}
            onToggleSurahList={() => update({ showSurahList: !settings.showSurahList })}
          />

          {showContinueBanner && lastRead && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-surface px-4 py-2 text-sm">
              <span className="font-medium">{readerText.continueFromPrompt(`${surah.number}:${lastRead.ayah}`)}</span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setDismissedContinue(true);
                    document.getElementById(`ayah-${lastRead.ayah}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className="min-h-9 rounded-full bg-accent px-3.5 text-xs font-semibold text-on-accent"
                >
                  {readerText.continueJump}
                </button>
                <button
                  type="button"
                  aria-label={readerText.hidePanel}
                  onClick={() => setDismissedContinue(true)}
                  className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </span>
            </div>
          )}

          <ReaderControls
            mode={session.mode}
            view={session.view}
            onModeChange={changeMode}
            onModeIntent={session.prewarmEngine}
            onViewChange={session.setView}
          />

          <div
            className={cn(
              "grid items-start gap-x-6 gap-y-4 pb-12",
              isReading ? "grid-cols-1" : layoutClasses.reader.layout,
            )}
          >
            <AyahList
              surah={displaySurah}
              renderedCount={renderedCount}
              ayatWords={ayatWords}
              script={script.script}
              scriptWords={script.words}
              wordData={wordData}
              session={session}
              onOpenTafseer={setTafseerAyahIndex}
              className={isReading ? "reader-focus-target" : layoutClasses.reader.ayahColumn}
            />

            {!isReading && <SessionReport {...reportProps} className={layoutClasses.reader.reportColumn} />}
          </div>

          {/* Floating voice bar, only where the mic is used (Read with AI, Memorize).
              Sticky at the end of the column, so it floats over the ayat and
              rests above the phone tab bar (--tab-bar-h is 0 on wider screens
              and during a take). */}
          {!isReading && (
            <MicDock
              session={session}
              liveStream={recorder.liveStream}
              onOpenStats={() => setIsStatsOpen(true)}
              className="sticky bottom-[calc(12px+max(var(--tab-bar-h),env(safe-area-inset-bottom)))] z-20 mx-auto mb-4 w-full max-w-[560px]"
            />
          )}
         </div>
        </div>
      </div>

      {hasOpenedSettings && <SettingsSheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen} />}

      {hasOpenedStats && (
        <StatsSheet
          open={isStatsOpen}
          // Closing the sheet also stops a recording that is playing.
          onOpenChange={(open) => {
            setIsStatsOpen(open);
            if (!open) playback.stop();
          }}
          {...reportProps}
        />
      )}

      {hasOpenedTafseer && (
        <TafseerSheet
          surah={displaySurah}
          ayah={selectedAyah}
          tafseer={selectedAyah ? (surahTafseer.byAyah?.get(selectedAyah.number) ?? null) : null}
          status={surahTafseer.status}
          onRetry={surahTafseer.retry}
          otherTafseerLanguages={otherTafseerLanguages}
          sourceId={settings.tafseerSourceId}
          onChooseSource={(tafseerSourceId) => update({ tafseerSourceId })}
          onClose={() => setTafseerAyahIndex(null)}
        />
      )}
    </div>
  );
}
