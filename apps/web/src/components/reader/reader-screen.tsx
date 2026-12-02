"use client";

import { useOffline } from "next/offline";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { OfflineBanner } from "@/components/layout/offline-banner";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { createPronunciationEngine } from "@/lib/pronunciation/create-pronunciation-engine";
import { ONLINE_ONLY_MODES, isReaderMode } from "@/lib/reader/reader-types";
import { splitAyahWords, type SessionStats } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";
import type { PronunciationEngine } from "@/types/pronunciation";
import type { SurahDetail, Tafseer } from "@/types/quran";

import { AyahAudioProvider } from "./audio/ayah-audio-context";
import { AyahList } from "./ayah-list";
import { useReaderSession } from "./hooks/use-reader-session";
import { useSimulatedPlayback, type PlaybackTarget } from "./hooks/use-simulated-playback";
import { useTranslatedSurah } from "./hooks/use-translated-surah";
import { MicDock } from "./mic-dock";
import { ReaderControls } from "./reader-controls";
import { ReaderTopBar } from "./reader-top-bar";
import { SessionReport } from "./session-report/session-report";
import { useReaderSettings } from "./settings/reader-settings-context";
import { SettingsSheet } from "./settings/settings-sheet";
import { SurahSidebar, type SidebarSurah } from "./surah-sidebar";
import { TafseerSheet } from "./tafseer-sheet";

interface ReaderScreenProps {
  surah: SurahDetail;
  tafseer: Tafseer[];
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

function ReaderLayout({ surah, tafseer, otherTafseerLanguages, previousSlug, nextSlug, surahList, engine }: ReaderScreenProps) {
  const text = useUiText();
  const isOffline = useOffline();
  const { settings, update } = useReaderSettings();
  // The chosen translation, if it differs from the cached default (loaded from the CDN).
  const displaySurah = useTranslatedSurah(surah, settings.translationId);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [tafseerAyahIndex, setTafseerAyahIndex] = useState<number | null>(null);

  const tafseerByAyah = useMemo(() => new Map(tafseer.map((entry) => [entry.ayahNumber, entry])), [tafseer]);

  const selectedAyah = tafseerAyahIndex === null ? null : (displaySurah.ayat[tafseerAyahIndex] ?? null);

  const [defaultEngine] = useState(createPronunciationEngine);
  const activeEngine = engine ?? defaultEngine;

  const ayatWords = useMemo(() => splitAyahWords(surah.ayat), [surah.ayat]);
  const ayahNumbers = useMemo(() => surah.ayat.map((ayah) => ayah.number), [surah.ayat]);

  const statsRef = useRef<SessionStats | null>(null);

  const getPlaybackDuration = useCallback((target: PlaybackTarget) => {
    const stats = statsRef.current;
    if (!stats) return 0;

    return target === "full" ? stats.elapsedSeconds : (stats.perAyah[target]?.durationSeconds ?? 0);
  }, []);

  const playback = useSimulatedPlayback(getPlaybackDuration);

  const session = useReaderSession({
    surahNumber: surah.number,
    ayahNumbers,
    ayatWords,
    engine: activeEngine,
    initialMode: "read",
    onListeningStart: playback.stop,
  });

  useEffect(() => {
    statsRef.current = session.stats;
  }, [session.stats]);

  const isModeBlockedOffline = isOffline && ONLINE_ONLY_MODES.includes(session.mode);
  const { setMode } = session;

  useEffect(() => {
    if (isModeBlockedOffline) setMode("read");
  }, [isModeBlockedOffline, setMode]);

  // ?mode=ai links ("Read with AI") are read here, not on the server, so the
  // page HTML stays the same for every URL variant and stays cacheable.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("mode");
    if (isReaderMode(requested) && requested !== "read") setMode(requested);
  }, [setMode]);

  const isChecking = session.mode !== "read";

  // Read with AI and Memorize need the mic and report, so only plain reading
  // lets the panel be hidden. Hiding itself is CSS (data-reader-* on <html>,
  // see globals.css), so the server HTML is identical for every reader.
  const isReading = session.mode === "read";
  const isPanelVisible = settings.showSessionPanel || !isReading;

  return (
    <div className="flex flex-1 flex-col">
      <OfflineBanner message={text.offline.reader} />

      <div className={cn("reader-shell", layoutClasses.reader.shell)}>
        <SurahSidebar surahs={surahList} currentNumber={surah.number} />

        <div className={cn(layoutClasses.pageContainer, "@container min-w-0")}>
          <ReaderTopBar
            surah={displaySurah}
            previousSlug={previousSlug}
            nextSlug={nextSlug}
            onOpenSettings={() => setIsSettingsOpen(true)}
            isSurahListVisible={settings.showSurahList}
            onToggleSurahList={() => update({ showSurahList: !settings.showSurahList })}
            isPanelVisible={isPanelVisible}
            onTogglePanel={isReading ? () => update({ showSessionPanel: !settings.showSessionPanel }) : null}
          />

          <ReaderControls
            mode={session.mode}
            view={session.view}
            isOffline={isOffline}
            stats={session.stats}
            onModeChange={session.setMode}
            onViewChange={session.setView}
          />

          <div
            className={cn(
              "grid items-start gap-x-6 gap-y-4 pb-12",
              layoutClasses.reader.layout,
              isReading && "reader-grid-read",
            )}
          >
            <AyahList
              surah={displaySurah}
              ayatWords={ayatWords}
              session={session}
              onOpenTafseer={setTafseerAyahIndex}
              className={cn(layoutClasses.reader.ayahColumn, isReading && "reader-focus-target")}
            />

            <SessionReport
              surahNumber={surah.number}
              stats={session.stats}
              isChecking={isChecking}
              playback={playback}
              className={cn(layoutClasses.reader.reportColumn, isReading && "reader-panel-hideable")}
            />

            <MicDock
              session={session}
              className={cn(
                "sticky bottom-[calc(12px+env(safe-area-inset-bottom))] z-20",
                layoutClasses.reader.micColumn,
                isReading && "reader-panel-hideable",
              )}
            />
          </div>
        </div>
      </div>

      <SettingsSheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen} />

      <TafseerSheet
        surah={displaySurah}
        ayah={selectedAyah}
        tafseer={selectedAyah ? (tafseerByAyah.get(selectedAyah.number) ?? null) : null}
        otherTafseerLanguages={otherTafseerLanguages}
        onClose={() => setTafseerAyahIndex(null)}
      />
    </div>
  );
}
