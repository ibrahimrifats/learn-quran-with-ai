"use client";

import { useOffline } from "next/offline";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { OfflineBanner } from "@/components/layout/offline-banner";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { createPronunciationEngine } from "@/lib/pronunciation/create-pronunciation-engine";
import { ONLINE_ONLY_MODES, type ReaderMode } from "@/lib/reader/reader-types";
import { splitAyahWords, type SessionStats } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";
import type { PronunciationEngine } from "@/types/pronunciation";
import type { ReaderSettings } from "@/lib/reader/reader-settings";
import type { TranslationOption } from "@/lib/reader/translation-options";
import type { SurahDetail, SurahSummary, Tafseer } from "@/types/quran";

import { AyahAudioProvider } from "./audio/ayah-audio-context";
import { AyahList } from "./ayah-list";
import { useReaderSession } from "./hooks/use-reader-session";
import { useSimulatedPlayback, type PlaybackTarget } from "./hooks/use-simulated-playback";
import { MicDock } from "./mic-dock";
import { ReaderControls } from "./reader-controls";
import { ReaderTopBar } from "./reader-top-bar";
import { SessionReport } from "./session-report/session-report";
import { ReaderSettingsProvider, useReaderSettings } from "./settings/reader-settings-context";
import { SettingsSheet } from "./settings/settings-sheet";
import { useReaderTypography } from "./settings/use-reader-typography";
import { SurahSidebar } from "./surah-sidebar";
import { TafseerSheet } from "./tafseer-sheet";

interface ReaderScreenProps {
  surah: SurahDetail;
  tafseer: Tafseer[];
  previousSlug: string | null;
  nextSlug: string | null;
  initialMode: ReaderMode;
  surahList: SurahSummary[];
  initialSettings: ReaderSettings;
  translationOptions: TranslationOption[];
  engine?: PronunciationEngine;
}

/** Provides the reader settings to everything inside the reader. */
export function ReaderScreen({ initialSettings, translationOptions, ...props }: ReaderScreenProps) {
  return (
    <ReaderSettingsProvider initialSettings={initialSettings} translationOptions={translationOptions}>
      <AyahAudioProvider>
        <ReaderLayout {...props} />
      </AyahAudioProvider>
    </ReaderSettingsProvider>
  );
}

function ReaderLayout({
  surah,
  tafseer,
  previousSlug,
  nextSlug,
  initialMode,
  surahList,
  engine,
}: Omit<ReaderScreenProps, "initialSettings" | "translationOptions">) {
  const text = useUiText();
  const isOffline = useOffline();
  const typography = useReaderTypography();
  const { settings, update } = useReaderSettings();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [tafseerAyahIndex, setTafseerAyahIndex] = useState<number | null>(null);

  const tafseerByAyah = useMemo(() => new Map(tafseer.map((entry) => [entry.ayahNumber, entry])), [tafseer]);

  const selectedAyah = tafseerAyahIndex === null ? null : (surah.ayat[tafseerAyahIndex] ?? null);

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
    initialMode,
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

  const isChecking = session.mode !== "read";

  // Read with AI and Memorize need the mic and report, so choosing either
  // always shows the panel; only plain reading lets the reader hide it.
  const canHidePanel = session.mode === "read";
  const isPanelVisible = settings.showSessionPanel || !canHidePanel;
  const isSurahListVisible = settings.showSurahList;
  // Both sides hidden: a clean page with no card, only the words (tablet+).
  const isFocusMode = !isPanelVisible && !isSurahListVisible;

  // Hidden panels use `tablet:hidden`, not removal: on phones the panel is the
  // sticky mic bar, so a choice made on desktop must never take it away.
  const panelClass = isPanelVisible ? "" : "tablet:hidden";

  return (
    <div className="flex flex-1 flex-col" style={typography.style}>
      <OfflineBanner message={text.offline.reader} />

      <div className={isSurahListVisible ? layoutClasses.reader.shell : undefined}>
        {isSurahListVisible && <SurahSidebar surahs={surahList} currentNumber={surah.number} />}

        <div className={cn(layoutClasses.pageContainer, "@container min-w-0")}>
          <ReaderTopBar
            surah={surah}
            previousSlug={previousSlug}
            nextSlug={nextSlug}
            onOpenSettings={() => setIsSettingsOpen(true)}
            isSurahListVisible={isSurahListVisible}
            onToggleSurahList={() => update({ showSurahList: !isSurahListVisible })}
            isPanelVisible={isPanelVisible}
            onTogglePanel={canHidePanel ? () => update({ showSessionPanel: !isPanelVisible }) : null}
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
              isPanelVisible ? layoutClasses.reader.layout : "grid-cols-1",
            )}
          >
            <AyahList
              surah={surah}
              ayatWords={ayatWords}
              session={session}
              onOpenTafseer={setTafseerAyahIndex}
              className={
                isPanelVisible
                  ? layoutClasses.reader.ayahColumn
                  : isFocusMode
                    ? layoutClasses.reader.focusColumn
                    : undefined
              }
            />

            <SessionReport
              surahNumber={surah.number}
              stats={session.stats}
              isChecking={isChecking}
              playback={playback}
              className={cn(isPanelVisible && layoutClasses.reader.reportColumn, panelClass)}
            />

            <MicDock
              session={session}
              className={cn(
                "sticky bottom-[calc(12px+env(safe-area-inset-bottom))] z-20",
                isPanelVisible && layoutClasses.reader.micColumn,
                panelClass,
              )}
            />
          </div>
        </div>
      </div>

      <SettingsSheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen} />

      <TafseerSheet
        surah={surah}
        ayah={selectedAyah}
        tafseer={selectedAyah ? (tafseerByAyah.get(selectedAyah.number) ?? null) : null}
        onClose={() => setTafseerAyahIndex(null)}
      />
    </div>
  );
}
