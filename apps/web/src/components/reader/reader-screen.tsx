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
import type { SurahDetail, Tafseer } from "@/types/quran";

import { AyahList } from "./ayah-list";
import { useReaderSession } from "./hooks/use-reader-session";
import { useSimulatedPlayback, type PlaybackTarget } from "./hooks/use-simulated-playback";
import { MicDock } from "./mic-dock";
import { ReaderControls } from "./reader-controls";
import { ReaderTopBar } from "./reader-top-bar";
import { SessionReport } from "./session-report/session-report";
import { TafseerSheet } from "./tafseer-sheet";

interface ReaderScreenProps {
  surah: SurahDetail;
  tafseer: Tafseer[];
  previousSlug: string | null;
  nextSlug: string | null;
  initialMode: ReaderMode;
  engine?: PronunciationEngine;
}

export function ReaderScreen({
  surah,
  tafseer,
  previousSlug,
  nextSlug,
  initialMode,
  engine,
}: ReaderScreenProps) {
  const text = useUiText();
  const isOffline = useOffline();

  const [tafseerAyahIndex, setTafseerAyahIndex] = useState<number | null>(null);

  const tafseerByAyah = useMemo(
    () => new Map(tafseer.map((entry) => [entry.ayahNumber, entry])),
    [tafseer],
  );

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

  return (
    <div className="flex flex-1 flex-col">
      <OfflineBanner message={text.offline.reader} />

      <div className={layoutClasses.pageContainer}>
        <ReaderTopBar surah={surah} previousSlug={previousSlug} nextSlug={nextSlug} />

        <ReaderControls
          mode={session.mode}
          view={session.view}
          isOffline={isOffline}
          stats={session.stats}
          onModeChange={session.setMode}
          onViewChange={session.setView}
        />

        <div className={cn("grid items-start gap-x-6 gap-y-4 pb-12", layoutClasses.reader.layout)}>
          <AyahList
            surah={surah}
            ayatWords={ayatWords}
            session={session}
            onOpenTafseer={setTafseerAyahIndex}
            className="desktop:col-start-1 desktop:row-span-2 desktop:row-start-1"
          />

          <SessionReport
            surahNumber={surah.number}
            stats={session.stats}
            isChecking={isChecking}
            playback={playback}
            className="desktop:col-start-2 desktop:row-start-2"
          />

          <MicDock
            session={session}
            className="sticky bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 desktop:relative desktop:col-start-2 desktop:row-start-1"
          />
        </div>
      </div>

      <TafseerSheet
        surah={surah}
        ayah={selectedAyah}
        tafseer={selectedAyah ? (tafseerByAyah.get(selectedAyah.number) ?? null) : null}
        onClose={() => setTafseerAyahIndex(null)}
      />
    </div>
  );
}
