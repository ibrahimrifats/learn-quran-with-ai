"use client";

import { Download, LoaderCircle, Move, Pause, Play, Plus, RotateCcw, Sparkles, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { translationForLocale } from "@/lib/reader/reader-settings";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ayahAudioSources } from "@/config/recitation";
import { clientServices } from "@/data/client-services";
import type { SurahTimings } from "@/data/ports/recitation-ports";
import { useUiText } from "@/i18n/ui-text/client";
import { loadPublicJson } from "@/lib/quran-data/public-json";
import { stripFootnoteMarkers } from "@/lib/quran-data/translation-format";
import {
  ANIMATED_LOOKS,
  ANIMATED_MOTIONS,
  ANIMATED_PACES,
  buildTimeline,
  MAX_ANIMATED_SCENES,
  sceneAtTime,
  type AnimatedLook,
  type AnimatedMotion,
  type AnimatedPaceId,
} from "@/lib/verse-cards/animated-timing";
import {
  CARD_RATIOS,
  NOOR_HEIGHTS,
  NOOR_WIDTH,
  type CardOptions,
  type CardRatio,
} from "@/lib/verse-cards/card-types";
import {
  DEFAULT_TEXT_OFFSETS,
  hasCustomOffsets,
  MOVABLE_PARTS,
  nudgeOffset,
  snapToCenter,
  type MovablePart,
} from "@/lib/verse-cards/text-positions";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";
import type { ArabicSurahFile, TranslationManifest, TranslationSurahFile } from "@/types/translation";

import { VersePicker } from "../verse-picker";
import { drawAnimatedFrame, preloadAnimatedAssets, type AnimatedSceneData, type LoadedAnimatedAssets } from "./animated-canvas";
import { exportAnimatedVideo, supportsWebCodecsMp4, videoFileName } from "./export-video";

interface AnimatedVerseStudioProps {
  surahs: SurahSummary[];
  surah: SurahSummary;
  initialAyah: number;
  defaultTranslationId: string;
  options: CardOptions;
  onChooseVerse: (surah: number, ayah: number) => void;
  onOptionsChange: (changes: Partial<CardOptions>) => void;
}

export function AnimatedVerseStudio({
  surahs,
  surah,
  initialAyah,
  defaultTranslationId,
  options,
  onChooseVerse,
  onOptionsChange,
}: AnimatedVerseStudioProps) {
  const t = useUiText().verseCards;
  const a = t.animated;
  const locale = useCurrentLocale();
  const translationId = translationForLocale(useReaderSettings().settings, locale) ?? defaultTranslationId;

  const [sceneCount, setSceneCount] = useState(1);
  const [look, setLook] = useState<AnimatedLook>("night");
  const [motion, setMotion] = useState<AnimatedMotion>("word");
  const [pace, setPace] = useState<AnimatedPaceId>("balanced");
  const [ratio, setRatio] = useState<CardRatio>("9:16");
  const [includeAudio, setIncludeAudio] = useState(false);
  const [followRecitation, setFollowRecitation] = useState(true);

  const [isPlaying, setIsPlaying] = useState(true);
  const [playheadMs, setPlayheadMs] = useState(0);
  const [activePart, setActivePart] = useState<MovablePart>("arabic");
  const [snapGuides, setSnapGuides] = useState({ x: false, y: false });

  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportError, setExportError] = useState(false);
  const [audioCorsNote, setAudioCorsNote] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [scenes, setScenes] = useState<AnimatedSceneData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [assets, setAssets] = useState<LoadedAnimatedAssets>({ bgImage: null, logo: null });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastAudioSceneRef = useRef<number>(-1);
  const dragRef = useRef<{
    part: MovablePart;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
  } | null>(null);

  const effectiveOptions: CardOptions = useMemo(() => ({ ...options, ratio }), [options, ratio]);

  // Load Arabic, translation, and word timings for the selected ayah range.
  useEffect(() => {
    let isCurrent = true;
    const endAyah = Math.min(surah.ayahCount, initialAyah + sceneCount - 1);

    Promise.all([
      loadPublicJson<ArabicSurahFile>(`arabic/${surah.number}.json`),
      loadPublicJson<TranslationSurahFile>(`translations/${translationId}/${surah.number}.json`),
      loadPublicJson<TranslationManifest>("manifest.json"),
      clientServices.recitationTimings.getSurahTimings(surah.number).catch((): SurahTimings | null => null),
    ])
      .then(([arabic, translation, manifest, timings]) => {
        if (!isCurrent) return;
        const lang = manifest?.translations.find((entry) => entry.id === translationId)?.languageCode ?? "en";
        const built: AnimatedSceneData[] = [];
        for (let num = initialAyah; num <= endAyah; num++) {
          const ar = arabic?.ayat.find((entry) => entry.ayah === num)?.text;
          if (!ar) continue;
          const tr = translation?.ayat.find((entry) => entry.ayah === num)?.text ?? "";
          built.push({
            surah: surah.number,
            ayah: num,
            arabic: ar,
            translation: stripFootnoteMarkers(tr),
            translationLanguage: lang,
            surahEn: surah.nameTransliterated,
            surahAr: `سورة ${surah.nameArabic}`,
            wordTimings: timings?.get(num) ?? null,
          });
        }
        setScenes(built);
        setIsLoading(false);
        setPlayheadMs(0);
      })
      .catch(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [surah, initialAyah, sceneCount, translationId]);

  useEffect(() => {
    let isCurrent = true;
    void preloadAnimatedAssets(look).then((loaded) => {
      if (isCurrent) setAssets(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [look]);

  const timeline = useMemo(
    () =>
      buildTimeline(scenes, {
        pace,
        followRecitation: includeAudio && followRecitation,
        showTranslation: effectiveOptions.showTranslation,
      }),
    [scenes, pace, includeAudio, followRecitation, effectiveOptions.showTranslation],
  );

  // Playback loop (60 fps) + live preview recitation audio when Audio is on.
  useEffect(() => {
    if (!isPlaying || timeline.totalDurationMs <= 0) {
      audioRef.current?.pause();
      lastAudioSceneRef.current = -1;
      return;
    }

    let frameId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(100, now - lastNow);
      lastNow = now;
      setPlayheadMs((prev) => (prev + dt) % timeline.totalDurationMs);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, timeline.totalDurationMs]);

  const activeFrame = useMemo(() => sceneAtTime(timeline, playheadMs), [timeline, playheadMs]);

  // Sync live preview audio when playing with audio enabled.
  useEffect(() => {
    if (!includeAudio || !isPlaying || !activeFrame || !scenes[activeFrame.sceneIndex]) {
      audioRef.current?.pause();
      lastAudioSceneRef.current = -1;
      return;
    }
    if (lastAudioSceneRef.current === activeFrame.sceneIndex) return;
    lastAudioSceneRef.current = activeFrame.sceneIndex;

    const scene = scenes[activeFrame.sceneIndex];
    const url = ayahAudioSources(scene.surah, scene.ayah)[0];
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    audio.src = url;
    audio.currentTime = Math.max(0, activeFrame.localTimeMs / 1000);
    void audio.play().catch(() => {});
  }, [includeAudio, isPlaying, activeFrame, scenes]);

  useEffect(() => () => audioRef.current?.pause(), []);

  // Draw the current frame onto the preview canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame || !scenes[activeFrame.sceneIndex]) return;
    const width = NOOR_WIDTH;
    const height = NOOR_HEIGHTS[ratio];
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    drawAnimatedFrame(ctx, {
      scene: scenes[activeFrame.sceneIndex],
      sceneIndex: activeFrame.sceneIndex,
      timeline,
      localTimeMs: activeFrame.localTimeMs,
      fadeOutAlpha: activeFrame.fadeOutAlpha,
      look,
      motion,
      options: effectiveOptions,
      followRecitation: includeAudio && followRecitation,
      reciterCredit: includeAudio ? a.reciterCredit : null,
      assets,
    });
  }, [activeFrame, scenes, timeline, look, motion, effectiveOptions, ratio, includeAudio, followRecitation, a.reciterCredit, assets]);

  // Dragging & keyboard nudging on the animated stage (shares fractional offsets with Still cards).
  const updateOffset = useCallback(
    (part: MovablePart, nextOffset: { x: number; y: number }, withSnap: boolean) => {
      if (withSnap) {
        const snapped = snapToCenter(nextOffset);
        setSnapGuides({ x: snapped.snappedX, y: snapped.snappedY });
        onOptionsChange({ offsets: { ...options.offsets, [part]: snapped.offset } });
      } else {
        onOptionsChange({ offsets: { ...options.offsets, [part]: nextOffset } });
      }
    },
    [onOptionsChange, options.offsets],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    dragRef.current = {
      part: activePart,
      startX: event.clientX,
      startY: event.clientY,
      originX: options.offsets[activePart].x,
      originY: options.offsets[activePart].y,
      width: rect.width,
      height: rect.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (event.clientX - drag.startX) / drag.width;
    const dy = (event.clientY - drag.startY) / drag.height;
    updateOffset(drag.part, { x: drag.originX + dx, y: drag.originY + dy }, true);
  };

  const endDrag = () => {
    dragRef.current = null;
    setSnapGuides({ x: false, y: false });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const nudged = nudgeOffset(options.offsets[activePart], event.key, event.shiftKey);
    if (!nudged) return;
    event.preventDefault();
    updateOffset(activePart, nudged, false);
  };

  const handleSmart = () => {
    setMotion("word");
    setPace("balanced");
    setIsPlaying(true);
    setPlayheadMs(0);
  };

  const handleExport = async () => {
    if (scenes.length === 0) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsPlaying(false);
    setExportError(false);
    setAudioCorsNote(false);
    setExportProgress(1);

    try {
      const exported = await exportAnimatedVideo({
        scenes,
        timeline,
        look,
        motion,
        options: effectiveOptions,
        includeAudio,
        followRecitation: includeAudio && followRecitation,
        reciterCredit: a.reciterCredit,
        onProgress: setExportProgress,
        signal: controller.signal,
      });

      if (exported.audioCorsBlocked) setAudioCorsNote(true);
      const first = scenes[0].ayah;
      const last = scenes[scenes.length - 1].ayah;
      const name = videoFileName(surah.number, first, last, exported.format);
      const url = URL.createObjectURL(exported.blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (error) {
      if ((error as DOMException)?.name !== "AbortError") setExportError(true);
    } finally {
      abortRef.current = null;
      setExportProgress(null);
    }
  };

  const webCodecsReady = supportsWebCodecsMp4();
  const canAddNext = initialAyah + sceneCount - 1 < surah.ayahCount && sceneCount < MAX_ANIMATED_SCENES;
  const isCustomOffset = hasCustomOffsets(options.offsets);

  return (
    <div className="grid gap-6 desktop:grid-cols-[minmax(0,1fr)_360px] desktop:items-start">
      {/* Preview stage & timeline */}
      <section className="flex flex-col gap-4 rounded-3xl bg-surface p-5">
        {isLoading ? (
          <p role="status" className="animate-pulse py-16 text-center text-sm text-muted">
            {t.loading}
          </p>
        ) : (
          <>
            <div
              ref={stageRef}
              tabIndex={0}
              role="application"
              aria-label={t.moveTextHint}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={handleKeyDown}
              className="relative mx-auto w-full max-w-[340px] cursor-grab touch-none overflow-hidden rounded-2xl bg-black ring-1 ring-line-2 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              style={{ aspectRatio: `${NOOR_WIDTH} / ${NOOR_HEIGHTS[ratio]}` }}
            >
              <canvas ref={canvasRef} className="block size-full" />
              {snapGuides.x && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-s border-dashed border-accent/90" />
              )}
              {snapGuides.y && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-accent/90" />
              )}
            </div>

            {/* Playback & drag part selector */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button variant="fill" onClick={() => setIsPlaying((p) => !p)} aria-label={isPlaying ? a.pause : a.play}>
                  {isPlaying ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
                  {isPlaying ? a.pause : a.play}
                </Button>
                <Button variant="quiet" onClick={handleSmart} title={a.smartHint}>
                  <Sparkles aria-hidden="true" className="size-4 text-accent" />
                  {a.smart}
                </Button>
              </div>
              <span className="text-xs font-medium text-muted tabular-nums">
                {a.totalDuration((timeline.totalDurationMs / 1000).toFixed(1))}
              </span>
            </div>

            {/* Movable text controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={t.movePartLabel}>
                <Move aria-hidden="true" className="me-1 size-4 text-muted" />
                {MOVABLE_PARTS.map((part) => (
                  <button
                    key={part}
                    type="button"
                    role="radio"
                    aria-checked={activePart === part}
                    onClick={() => setActivePart(part)}
                    className={cn(
                      "min-h-9 rounded-full px-3 text-xs font-medium transition-colors",
                      activePart === part ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-text",
                    )}
                  >
                    {t.movableParts[part]}
                  </button>
                ))}
              </div>
              {isCustomOffset && (
                <button
                  type="button"
                  onClick={() => onOptionsChange({ offsets: DEFAULT_TEXT_OFFSETS })}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-xs font-medium text-text hover:bg-line"
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  {t.resetPosition}
                </button>
              )}
            </div>

            {/* Scene timeline chips */}
            <div className="flex flex-col gap-2 border-t border-line pt-3">
              <span className="text-xs font-semibold text-muted">{a.timeline}</span>
              <div className="flex flex-wrap items-center gap-2">
                {timeline.scenes.map((scene) => {
                  const isCurrent = activeFrame?.sceneIndex === scene.index;
                  const refLabel = `${scene.surah}:${scene.ayah}`;
                  return (
                    <div
                      key={refLabel}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-1 rounded-full border ps-3 pe-1.5 text-sm",
                        isCurrent ? "border-accent bg-accent/10 text-text" : "border-line bg-surface-2 text-muted",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setPlayheadMs(scene.startMs + Math.round(scene.arabicEndMs * 0.85));
                        }}
                        className="flex items-center gap-1.5 py-1.5 font-medium tabular-nums"
                      >
                        <span>{refLabel}</span>
                        <span className="text-xs opacity-75">{a.sceneDuration((scene.durationMs / 1000).toFixed(1))}</span>
                      </button>
                      {timeline.scenes.length > 1 && scene.index === timeline.scenes.length - 1 && (
                        <button
                          type="button"
                          aria-label={a.removeScene(refLabel)}
                          onClick={() => setSceneCount((c) => Math.max(1, c - 1))}
                          className="grid size-8 place-items-center rounded-full hover:bg-surface"
                        >
                          <X aria-hidden="true" className="size-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {canAddNext && (
                  <button
                    type="button"
                    onClick={() => setSceneCount((c) => Math.min(MAX_ANIMATED_SCENES, c + 1))}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-line px-3.5 text-sm font-medium text-accent hover:bg-surface-2"
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    {a.addNextAyah}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Controls panel */}
      <aside className="flex flex-col gap-5 rounded-3xl bg-surface p-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-muted">{t.pickVerse}</span>
          <VersePicker
            surahs={surahs}
            surah={surah}
            ayah={initialAyah}
            onChange={(s, ay) => {
              setSceneCount(1);
              onChooseVerse(s, ay);
            }}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-muted">{a.look}</span>
          <SegmentedControl
            label={a.look}
            stretch
            value={look}
            onChange={setLook}
            options={ANIMATED_LOOKS.map((value) => ({ value, label: a.looks[value] }))}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-muted">{a.motion}</span>
          <SegmentedControl
            label={a.motion}
            stretch
            value={motion}
            onChange={setMotion}
            options={ANIMATED_MOTIONS.map((value) => ({ value, label: a.motions[value] }))}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-muted">{a.pace}</span>
          <SegmentedControl
            label={a.pace}
            stretch
            value={pace}
            onChange={setPace}
            options={ANIMATED_PACES.map((entry) => ({ value: entry.id, label: a.paces[entry.id] }))}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-muted">{t.size}</span>
          <SegmentedControl
            label={t.size}
            stretch
            value={ratio}
            onChange={setRatio}
            options={CARD_RATIOS.map((value) => ({ value, label: `${t.ratios[value]} (${value})` }))}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={includeAudio}
              onChange={(event) => setIncludeAudio(event.target.checked)}
              className="size-5 accent-(--color-accent)"
            />
            <Volume2 aria-hidden="true" className="size-4 text-muted" />
            <span className="text-[15px]">{a.audio}</span>
          </label>
          {includeAudio && (
            <label className="ms-8 flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={followRecitation}
                onChange={(event) => setFollowRecitation(event.target.checked)}
                className="size-5 accent-(--color-accent)"
              />
              <span className="text-sm text-muted">{a.followRecitation}</span>
            </label>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-4">
          {exportProgress !== null ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-2 font-medium">
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  {a.exportingVideo(exportProgress)}
                </span>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="min-h-9 rounded-full px-3 text-sm font-medium text-bad hover:bg-surface-2"
                >
                  {a.cancelExport}
                </button>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${exportProgress}%` }} />
              </div>
            </div>
          ) : (
            <Button variant="gradient" disabled={scenes.length === 0} onClick={handleExport}>
              <Download aria-hidden="true" className="size-4" />
              {a.exportVideo}
            </Button>
          )}

          <p className="text-center text-xs text-muted tabular-nums">
            {a.exportMeta(webCodecsReady ? "MP4" : "WebM", NOOR_WIDTH, NOOR_HEIGHTS[ratio])}
          </p>
          {!webCodecsReady && <p className="text-center text-xs text-muted">{a.webmFallbackNote}</p>}
          {audioCorsNote && <p className="text-center text-xs text-muted">{a.audioCorsFallback}</p>}
          {exportError && (
            <p role="alert" className="text-center text-sm text-bad">
              {a.exportFailed}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
