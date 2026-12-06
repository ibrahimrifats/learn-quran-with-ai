"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { createPronunciationEngine } from "@/lib/pronunciation/create-pronunciation-engine";
import { isReaderMode, type ReaderMode } from "@/lib/reader/reader-types";
import { splitAyahWords } from "@/lib/reader/session-stats";
import { ayahClips, fullTakeSegments, type PlaybackSegment } from "@/lib/reader/take-clips";
import { cn } from "@/lib/utils";
import type { PronunciationEngine } from "@/types/pronunciation";
import type { SurahDetail } from "@/types/quran";

import { AyahAudioProvider, useAyahAudio } from "./audio/ayah-audio-context";
import { AyahList } from "./ayah-list";
import { useActivityTracker } from "./hooks/use-activity-tracker";
import { useReaderSession } from "./hooks/use-reader-session";
import { useRecordingPlayback, type PlaybackTarget } from "./hooks/use-recording-playback";
import { useTakeRecorder } from "./hooks/use-take-recorder";
import { useLastReadTracker } from "./hooks/use-last-read-tracker";
import { useProgressiveAyat } from "./hooks/use-progressive-ayat";
import { useSurahTafseer } from "./hooks/use-surah-tafseer";
import { useArabicScript } from "./hooks/use-arabic-script";
import { useTranslatedSurah } from "./hooks/use-translated-surah";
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
  const { settings, update } = useReaderSettings();
  // The chosen translation, if it differs from the cached default (loaded from the CDN).
  const displaySurah = useTranslatedSurah(surah, settings.translationId);
  const script = useArabicScript(surah.number, indopakWords, settings.arabicScript);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  const [tafseerAyahIndex, setTafseerAyahIndex] = useState<number | null>(null);

  const locale = useCurrentLocale();
  const isTafseerOpen = tafseerAyahIndex !== null;
  const surahTafseer = useSurahTafseer(locale, surah.slug, isTafseerOpen);

  const hasOpenedSettings = useHasBeenTrue(isSettingsOpen);
  const hasOpenedStats = useHasBeenTrue(isStatsOpen);
  const hasOpenedTafseer = useHasBeenTrue(isTafseerOpen);

  const selectedAyah = tafseerAyahIndex === null ? null : (displaySurah.ayat[tafseerAyahIndex] ?? null);

  const [defaultEngine] = useState(createPronunciationEngine);
  const activeEngine = engine ?? defaultEngine;

  const ayatWords = useMemo(() => splitAyahWords(surah.ayat), [surah.ayat]);
  const ayahNumbers = useMemo(() => surah.ayat.map((ayah) => ayah.number), [surah.ayat]);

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
  useLastReadTracker(surah.number, renderedCount);

  // Listening to a recitation or reciting counts as active even without touching the screen.
  const ayahAudio = useAyahAudio();
  const isListening = session.isListening;
  useActivityTracker(surah.number, session.mode, () => isListening || ayahAudio.playback.get().status === "playing");

  // Phones: in Read with AI and Memorize the mic bar takes the tab bar's place (globals.css).
  const isPractising = session.mode !== "read";
  useEffect(() => {
    document.documentElement.toggleAttribute("data-reader-practising", isPractising);
    return () => document.documentElement.removeAttribute("data-reader-practising");
  }, [isPractising]);

  // ?mode=ai links ("Read with AI") are read here, not on the server, so the
  // page HTML stays the same for every URL variant and stays cacheable.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("mode");
    if (isReaderMode(requested) && requested !== "read") setMode(requested);
  }, [setMode]);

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
          onClose={() => setTafseerAyahIndex(null)}
        />
      )}
    </div>
  );
}
