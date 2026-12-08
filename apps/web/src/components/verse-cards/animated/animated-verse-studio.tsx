"use client";

import {
  ArrowLeft,
  BookOpen,
  Download,
  Frame,
  LoaderCircle,
  Move,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { Button } from "@/components/ui/button";
import { ayahAudioSources } from "@/config/recitation";
import { routes } from "@/config/site-navigation";
import { clientServices } from "@/data/client-services";
import type { SurahTimings } from "@/data/ports/recitation-ports";
import { useUiText } from "@/i18n/ui-text/client";
import { loadPublicJson } from "@/lib/quran-data/public-json";
import { stripFootnoteMarkers } from "@/lib/quran-data/translation-format";
import { translationForLocale } from "@/lib/reader/reader-settings";
import {
  ANIMATED_MOTIONS,
  ANIMATED_PACES,
  buildTimeline,
  MAX_ANIMATED_SCENES,
  sceneAtTime,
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

import { CARD_GROUPS, type CardGroup } from "../card-registry";
import { VersePicker } from "../verse-picker";
import { drawAnimatedFrame, preloadAnimatedAssets, type AnimatedSceneData, type LoadedAnimatedAssets } from "./animated-canvas";
import { ANIMATED_LOOK_ITEMS, DEFAULT_ANIMATED_LOOK_ID } from "./animated-themes";
import { exportAnimatedVideo, supportsWebCodecsMp4, videoFileName } from "./export-video";

type ToolTab = "look" | "motion" | "verse" | "audio" | "format";

function formatTimecode(ms: number): string {
  const totalSec = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((totalSec - Math.floor(totalSec)) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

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

  const [activeTool, setActiveTool] = useState<ToolTab>("look");
  const [lookGroup, setLookGroup] = useState<CardGroup | "all">("all");
  const [sceneCount, setSceneCount] = useState(1);
  const [lookId, setLookId] = useState<string>(DEFAULT_ANIMATED_LOOK_ID);
  const [motion, setMotion] = useState<AnimatedMotion>("word");
  const [pace, setPace] = useState<AnimatedPaceId>("balanced");
  const [ratio, setRatio] = useState<CardRatio>("9:16");
  const [includeAudio, setIncludeAudio] = useState(true);
  const [followRecitation, setFollowRecitation] = useState(true);

  const [isPlaying, setIsPlaying] = useState(true);
  const [playheadMs, setPlayheadMs] = useState(0);
  const [selectedPart, setSelectedPart] = useState<MovablePart | null>(null);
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
    void preloadAnimatedAssets(lookId).then((loaded) => {
      if (isCurrent) setAssets(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [lookId]);

  const timeline = useMemo(
    () =>
      buildTimeline(scenes, {
        pace,
        followRecitation: includeAudio && followRecitation,
        showTranslation: effectiveOptions.showTranslation,
      }),
    [scenes, pace, includeAudio, followRecitation, effectiveOptions.showTranslation],
  );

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
      look: lookId,
      motion,
      options: effectiveOptions,
      followRecitation: includeAudio && followRecitation,
      reciterCredit: includeAudio ? a.reciterCredit : null,
      assets,
    });
  }, [activeFrame, scenes, timeline, lookId, motion, effectiveOptions, ratio, includeAudio, followRecitation, a.reciterCredit, assets]);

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

    const relY = (event.clientY - rect.top) / rect.height;
    const part: MovablePart =
      selectedPart ?? (relY < 0.2 ? "reference" : relY > 0.62 && effectiveOptions.showTranslation ? "translation" : "arabic");
    setSelectedPart(part);

    dragRef.current = {
      part,
      startX: event.clientX,
      startY: event.clientY,
      originX: options.offsets[part].x,
      originY: options.offsets[part].y,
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
    if (event.key === "Escape") {
      setSelectedPart(null);
      return;
    }
    const part = selectedPart ?? "arabic";
    const nudged = nudgeOffset(options.offsets[part], event.key, event.shiftKey);
    if (!nudged) return;
    event.preventDefault();
    if (!selectedPart) setSelectedPart(part);
    updateOffset(part, nudged, false);
  };

  const handleSmart = () => {
    setMotion("word");
    setPace("balanced");
    setIsPlaying(true);
    setPlayheadMs(0);
  };

  const handleScrub = (event: React.MouseEvent<HTMLDivElement>) => {
    if (timeline.totalDurationMs <= 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
    setIsPlaying(false);
    setPlayheadMs(Math.round(frac * timeline.totalDurationMs));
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
        look: lookId,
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
  const playheadPercent =
    timeline.totalDurationMs > 0 ? Math.min(100, Math.max(0, (playheadMs / timeline.totalDurationMs) * 100)) : 0;
  const rangeTitle =
    scenes.length > 1
      ? `${surah.nameTransliterated} ${scenes[0].ayah}–${scenes[scenes.length - 1].ayah}`
      : `${surah.nameTransliterated} ${surah.number}:${initialAyah}`;

  const visibleLooks = useMemo(
    () => (lookGroup === "all" ? ANIMATED_LOOK_ITEMS : ANIMATED_LOOK_ITEMS.filter((item) => item.group === lookGroup)),
    [lookGroup],
  );

  const tools: { id: ToolTab; label: string; icon: typeof Palette }[] = [
    { id: "look", label: a.look, icon: Palette },
    { id: "motion", label: a.motion, icon: Wand2 },
    { id: "verse", label: t.pickVerse, icon: BookOpen },
    { id: "audio", label: a.audio, icon: Volume2 },
    { id: "format", label: t.size, icon: Frame },
  ];

  const inspector = (
    <div className="flex flex-col gap-3 p-4">
      {activeTool === "look" && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-muted uppercase">{a.look}</span>
            <span className="text-xs text-muted tabular-nums">{t.cardCount(visibleLooks.length)}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {(["all", ...CARD_GROUPS] as const).map((group) => (
              <button
                key={group}
                type="button"
                aria-pressed={lookGroup === group}
                onClick={() => setLookGroup(group)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                  lookGroup === group ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-text",
                )}
              >
                {t.groups[group]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {visibleLooks.map((item) => {
              const isChosen = lookId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => setLookId(item.id)}
                  className={cn(
                    "flex flex-col overflow-hidden rounded-2xl border text-start transition-all",
                    isChosen ? "border-accent ring-2 ring-accent/40" : "border-line hover:border-line-2",
                  )}
                >
                  <span
                    className="grid h-16 w-full place-items-center px-2 font-quran text-base"
                    style={{
                      background: item.theme.bgImage ? `${item.theme.bg} url(${item.theme.bgImage}) center/cover` : item.swatchCss,
                      color: item.theme.arabicColor,
                    }}
                  >
                    بِسْمِ اللَّهِ
                  </span>
                  <span className="truncate bg-surface px-2.5 py-1.5 text-[11px] font-semibold">{item.name}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {activeTool === "motion" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            {ANIMATED_MOTIONS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={motion === value}
                onClick={() => setMotion(value)}
                className={cn(
                  "min-h-11 rounded-2xl border px-3 text-sm font-medium transition-colors",
                  motion === value ? "border-accent bg-accent/15 text-text" : "border-line bg-surface-2/60 text-muted hover:text-text",
                )}
              >
                {a.motions[value]}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold tracking-wide text-muted uppercase">{a.pace}</span>
            <div className="flex flex-wrap gap-1.5">
              {ANIMATED_PACES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={pace === entry.id}
                  onClick={() => setPace(entry.id)}
                  className={cn(
                    "min-h-9 rounded-full px-3 text-xs font-medium transition-colors",
                    pace === entry.id ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-text",
                  )}
                >
                  {a.paces[entry.id]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTool === "verse" && (
        <div className="flex flex-col gap-4">
          <VersePicker
            surahs={surahs}
            surah={surah}
            ayah={initialAyah}
            onChange={(s, ay) => {
              setSceneCount(1);
              onChooseVerse(s, ay);
            }}
          />

          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
              <Move aria-hidden="true" className="size-3.5" />
              {t.movePartLabel}
            </span>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.movePartLabel}>
              {MOVABLE_PARTS.map((part) => (
                <button
                  key={part}
                  type="button"
                  role="radio"
                  aria-checked={selectedPart === part}
                  onClick={() => setSelectedPart((current) => (current === part ? null : part))}
                  className={cn(
                    "min-h-9 rounded-full px-3 text-xs font-medium transition-colors",
                    selectedPart === part ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-text",
                  )}
                >
                  {t.movableParts[part]}
                </button>
              ))}
              {isCustomOffset && (
                <button
                  type="button"
                  onClick={() => onOptionsChange({ offsets: DEFAULT_TEXT_OFFSETS })}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full bg-surface-2 px-3 text-xs font-medium text-text hover:bg-line"
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  {t.resetPosition}
                </button>
              )}
            </div>
            <p className="text-xs text-muted">{t.moveTextHint}</p>
          </div>
        </div>
      )}

      {activeTool === "audio" && (
        <div className="flex flex-col gap-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl bg-surface-2/60 px-3.5">
            <input
              type="checkbox"
              checked={includeAudio}
              onChange={(event) => setIncludeAudio(event.target.checked)}
              className="size-5 accent-(--color-accent)"
            />
            <span className="text-sm font-medium">{a.audio}</span>
          </label>
          {includeAudio && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl bg-surface-2/40 px-3.5">
              <input
                type="checkbox"
                checked={followRecitation}
                onChange={(event) => setFollowRecitation(event.target.checked)}
                className="size-5 accent-(--color-accent)"
              />
              <span className="text-xs text-muted">{a.followRecitation}</span>
            </label>
          )}
          <p className="px-1 text-xs text-muted">{a.reciterCredit}</p>
        </div>
      )}

      {activeTool === "format" && (
        <div className="flex flex-col gap-2">
          {CARD_RATIOS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={ratio === value}
              onClick={() => setRatio(value)}
              className={cn(
                "flex min-h-12 items-center justify-between rounded-2xl border px-4 text-sm font-medium transition-colors",
                ratio === value ? "border-accent bg-accent/15 text-text" : "border-line bg-surface-2/60 text-muted hover:text-text",
              )}
            >
              <span>{t.ratios[value]}</span>
              <span className="text-xs tabular-nums opacity-75">
                {value} · {NOOR_WIDTH}×{NOOR_HEIGHTS[value]}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full flex-col bg-surface desktop:h-dvh desktop:overflow-hidden">
      {/* Full-app top bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5 tablet:px-4">
        <div className="flex items-center gap-2">
          <LocaleLink
            href={routes.verseCard(surah.number, initialAyah)}
            aria-label={t.title}
            className="grid size-9 place-items-center rounded-full bg-surface-2 text-text transition-colors hover:bg-line"
          >
            <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          </LocaleLink>
          <button
            type="button"
            onClick={() => setActiveTool("verse")}
            className="inline-flex min-h-9 items-center gap-2 rounded-full bg-surface-2 px-3.5 text-sm font-semibold hover:bg-line"
          >
            <BookOpen aria-hidden="true" className="size-4 text-accent" />
            <span>{rangeTitle}</span>
          </button>
          <button
            type="button"
            onClick={handleSmart}
            title={a.smartHint}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-xs font-medium text-text hover:bg-line"
          >
            <Sparkles aria-hidden="true" className="size-3.5 text-accent" />
            <span className="hidden tablet:inline">{a.smart}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTool("format")}
            className="hidden min-h-9 items-center rounded-full border border-line px-3 text-xs font-medium text-muted tabular-nums hover:text-text tablet:inline-flex"
          >
            1080p · {ratio}
          </button>

          {exportProgress !== null ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-accent" />
                {a.exportingVideo(exportProgress)}
              </span>
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="min-h-9 rounded-full bg-surface-2 px-3 text-xs font-medium text-bad hover:bg-line"
              >
                {a.cancelExport}
              </button>
            </div>
          ) : (
            <Button variant="gradient" disabled={scenes.length === 0} onClick={handleExport} className="h-9 rounded-full px-4 text-xs">
              <Download aria-hidden="true" className="size-3.5" />
              {a.exportVideo}
            </Button>
          )}
        </div>
      </header>

      {exportProgress !== null && (
        <div className="h-1 w-full shrink-0 bg-surface-2">
          <div className="h-full bg-accent transition-all" style={{ width: `${exportProgress}%` }} />
        </div>
      )}

      {/* Full-height studio workspace: no outer gap */}
      <div className="grid min-h-0 flex-1 desktop:grid-cols-[72px_300px_minmax(0,1fr)]">
        {/* Desktop left icon rail */}
        <nav
          aria-label={t.options}
          className="hidden flex-col items-center gap-1.5 border-e border-line bg-surface-2/40 py-3 desktop:flex"
        >
          {tools.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={cn(
                  "flex w-14 flex-col items-center gap-1 rounded-2xl py-2 text-[10px] font-semibold transition-colors",
                  active ? "bg-accent text-on-accent" : "text-muted hover:bg-surface-2 hover:text-text",
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
                <span className="max-w-full truncate px-1">{tool.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop scrollable inspector (all 70 looks!) */}
        <div className="hidden min-h-0 overflow-y-auto border-e border-line desktop:block">{inspector}</div>

        {/* Preview canvas + transport + timeline */}
        <div className="flex min-h-0 min-w-0 flex-col">
          {/* Preview stage fills available vertical height */}
          <div className="flex min-h-0 flex-1 items-center justify-center bg-surface-2/50 px-4 py-4">
            {isLoading ? (
              <p role="status" className="animate-pulse py-16 text-sm text-muted">
                {t.loading}
              </p>
            ) : (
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
                className="relative h-full max-h-[54dvh] max-w-full cursor-grab touch-none overflow-hidden rounded-2xl bg-black shadow-xl ring-1 ring-line-2 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent desktop:max-h-[60dvh]"
                style={{ aspectRatio: `${NOOR_WIDTH} / ${NOOR_HEIGHTS[ratio]}` }}
              >
                <canvas ref={canvasRef} className="block size-full" />
                {selectedPart && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute rounded-lg border-2 border-dashed border-accent bg-accent/10"
                    style={{
                      left: `${(selectedPart === "reference" ? 20 : 8) + options.offsets[selectedPart].x * 100}%`,
                      top: `${(selectedPart === "reference" ? 8 : selectedPart === "arabic" ? 36 : 58) + options.offsets[selectedPart].y * 100}%`,
                      width: selectedPart === "reference" ? "60%" : "84%",
                      height: selectedPart === "reference" ? "8%" : selectedPart === "arabic" ? "20%" : "16%",
                    }}
                  >
                    <span className="absolute -start-1.5 -top-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
                    <span className="absolute -end-1.5 -top-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
                    <span className="absolute -start-1.5 -bottom-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
                    <span className="absolute -end-1.5 -bottom-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
                    <span className="absolute -top-6 start-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-on-accent shadow">
                      {t.movableParts[selectedPart]}
                    </span>
                  </div>
                )}
                {snapGuides.x && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-s border-dashed border-accent/90" />
                )}
                {snapGuides.y && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-accent/90" />
                )}
              </div>
            )}
          </div>

          {/* Transport bar */}
          <div className="flex shrink-0 items-center justify-between border-y border-line px-4 py-2">
            <span className="text-xs font-medium text-muted tabular-nums">
              {formatTimecode(playheadMs)} / {formatTimecode(timeline.totalDurationMs)}
            </span>

            <button
              type="button"
              aria-label={isPlaying ? a.pause : a.play}
              onClick={() => setIsPlaying((p) => !p)}
              className="grid size-10 place-items-center rounded-full bg-surface-2 text-text transition-colors hover:bg-line"
            >
              {isPlaying ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
            </button>

            <button
              type="button"
              aria-label={a.audio}
              aria-pressed={includeAudio}
              onClick={() => setIncludeAudio((on) => !on)}
              className={cn(
                "grid size-10 place-items-center rounded-full transition-colors",
                includeAudio ? "bg-accent/15 text-accent" : "bg-surface-2 text-muted hover:text-text",
              )}
            >
              {includeAudio ? <Volume2 aria-hidden="true" className="size-4" /> : <VolumeX aria-hidden="true" className="size-4" />}
            </button>
          </div>

          {/* Visual multi-track timeline */}
          <div className="flex shrink-0 flex-col gap-2 px-4 py-3">
            <div
              onClick={handleScrub}
              className="relative flex min-h-12 cursor-pointer items-center gap-1.5 overflow-x-auto rounded-2xl bg-surface-2/70 p-2"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-accent"
                style={{ left: `${playheadPercent}%` }}
              >
                <span className="absolute -top-0.5 -left-1.5 size-3.5 rounded-full bg-accent shadow" />
              </div>

              {timeline.scenes.map((scene) => {
                const isCurrent = activeFrame?.sceneIndex === scene.index;
                const refLabel = `${scene.surah}:${scene.ayah}`;
                const weight = Math.max(1, Math.round(scene.durationMs / 1000));
                return (
                  <div
                    key={refLabel}
                    style={{ flexGrow: weight }}
                    className={cn(
                      "flex min-h-10 min-w-24 items-center justify-between gap-1 rounded-xl border ps-3 pe-1.5 text-xs font-semibold transition-colors",
                      isCurrent ? "border-accent bg-accent/15 text-text" : "border-line bg-surface text-muted",
                    )}
                  >
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setIsPlaying(false);
                        setPlayheadMs(scene.startMs + Math.round(scene.arabicEndMs * 0.85));
                      }}
                      className="flex items-center gap-1.5 py-1 tabular-nums"
                    >
                      <span>{refLabel}</span>
                      <span className="opacity-70">{a.sceneDuration((scene.durationMs / 1000).toFixed(1))}</span>
                    </button>
                    {timeline.scenes.length > 1 && scene.index === timeline.scenes.length - 1 && (
                      <button
                        type="button"
                        aria-label={a.removeScene(refLabel)}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSceneCount((c) => Math.max(1, c - 1));
                        }}
                        className="grid size-7 place-items-center rounded-full hover:bg-surface-2"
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
                  onClick={(event) => {
                    event.stopPropagation();
                    setSceneCount((c) => Math.min(MAX_ANIMATED_SCENES, c + 1));
                  }}
                  aria-label={a.addNextAyah}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl border border-dashed border-line px-3 text-xs font-semibold text-accent hover:bg-surface"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  <span className="hidden tablet:inline">{a.addNextAyah}</span>
                </button>
              )}
            </div>

            {includeAudio && (
              <div className="flex items-center gap-2 rounded-xl bg-accent/10 px-3 py-1.5 text-xs text-text">
                <Volume2 aria-hidden="true" className="size-3.5 shrink-0 text-accent" />
                <span className="truncate font-medium">{a.reciterCredit}</span>
              </div>
            )}

            {!webCodecsReady && <p className="text-center text-xs text-muted">{a.webmFallbackNote}</p>}
            {audioCorsNote && <p className="text-center text-xs text-muted">{a.audioCorsFallback}</p>}
            {exportError && (
              <p role="alert" className="text-center text-xs text-bad">
                {a.exportFailed}
              </p>
            )}
          </div>

          {/* Mobile/tablet bottom tool dock + scrollable tool panel */}
          <div className="border-t border-line desktop:hidden">
            <nav aria-label={t.options} className="grid grid-cols-5 gap-1 border-b border-line bg-surface-2/40 px-2 py-2">
              {tools.map((tool) => {
                const Icon = tool.icon;
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.id)}
                    className={cn(
                      "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-colors",
                      active ? "bg-accent text-on-accent" : "text-muted hover:text-text",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    <span className="max-w-full truncate">{tool.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="max-h-72 overflow-y-auto">{inspector}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
