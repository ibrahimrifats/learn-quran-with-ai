/**
 * Pure timing and sequencing math for Animated verse posts (spec §9).
 *
 * Smart timing:
 *   duration = clamp((1400 + arabicLetters * 120 + translationWords * 170) * pace, 2600, 9000) ms,
 *   rounded to 0.1 s (100 ms).
 * Pace multipliers (Slow → Fast): 1.35, 1.15, 1, 0.88, 0.76.
 * Each scene fades out over its last 450 ms.
 */

import type { WordTiming } from "@/types/recitation-timing";

import { countArabicLetters } from "./fit";

export const ANIMATED_LOOKS = ["night", "paper", "ink", "mint"] as const;
export type AnimatedLook = (typeof ANIMATED_LOOKS)[number];

export const ANIMATED_MOTIONS = ["word", "fade", "rise", "ink"] as const;
export type AnimatedMotion = (typeof ANIMATED_MOTIONS)[number];

export const ANIMATED_PACES = [
  { id: "slow", multiplier: 1.35 },
  { id: "gentle", multiplier: 1.15 },
  { id: "balanced", multiplier: 1 },
  { id: "brisk", multiplier: 0.88 },
  { id: "fast", multiplier: 0.76 },
] as const;

export type AnimatedPaceId = (typeof ANIMATED_PACES)[number]["id"];

export const SCENE_FADE_OUT_MS = 450;
export const MIN_SCENE_MS = 2600;
export const MAX_SCENE_MS = 9000;
export const MAX_ANIMATED_SCENES = 10;

export function paceMultiplier(pace: AnimatedPaceId): number {
  return ANIMATED_PACES.find((entry) => entry.id === pace)?.multiplier ?? 1;
}

export function countTranslationWords(translation: string): number {
  const trimmed = translation.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** Smart scene duration in ms, rounded to 0.1 s (spec §9). */
export function smartSceneDurationMs(arabic: string, translation: string, pace: number): number {
  const arabicLetters = countArabicLetters(arabic);
  const translationWords = countTranslationWords(translation);
  const raw = (1400 + arabicLetters * 120 + translationWords * 170) * pace;
  const clamped = Math.min(MAX_SCENE_MS, Math.max(MIN_SCENE_MS, raw));
  return Math.round(clamped / 100) * 100;
}

export interface AnimatedSceneInput {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
  /** Optional per-word [startMs, endMs] timings for recitation sync. */
  wordTimings?: readonly WordTiming[] | null;
  /** Optional actual audio duration in ms when recitation audio is loaded. */
  audioDurationMs?: number | null;
}

export interface TimelineScene {
  index: number;
  surah: number;
  ayah: number;
  startMs: number;
  endMs: number;
  durationMs: number;
  /** End of Arabic reveal (ms from scene start), after which translation appears. */
  arabicEndMs: number;
}

export interface AnimatedTimeline {
  scenes: TimelineScene[];
  totalDurationMs: number;
}

export function buildTimeline(
  scenes: readonly AnimatedSceneInput[],
  options: { pace: AnimatedPaceId; followRecitation: boolean; showTranslation: boolean },
): AnimatedTimeline {
  const mult = paceMultiplier(options.pace);
  const result: TimelineScene[] = [];
  let cursor = 0;

  for (let index = 0; index < scenes.length; index++) {
    const scene = scenes[index];
    const lastTimingEnd =
      scene.wordTimings && scene.wordTimings.length > 0 ? scene.wordTimings[scene.wordTimings.length - 1][1] : 0;

    let durationMs: number;
    let arabicEndMs: number;

    if (options.followRecitation && (lastTimingEnd > 0 || (scene.audioDurationMs ?? 0) > 0)) {
      const audioMs = Math.max(lastTimingEnd, scene.audioDurationMs ?? 0);
      durationMs = Math.max(MIN_SCENE_MS, Math.ceil((audioMs + SCENE_FADE_OUT_MS + 200) / 100) * 100);
      arabicEndMs = Math.min(durationMs - SCENE_FADE_OUT_MS - 300, Math.max(800, lastTimingEnd || audioMs * 0.72));
    } else {
      durationMs = smartSceneDurationMs(scene.arabic, options.showTranslation ? scene.translation : "", mult);
      // Arabic finishes revealing across ~55% of the scene, then translation settles before the 450 ms fade-out.
      arabicEndMs = Math.round((durationMs - SCENE_FADE_OUT_MS) * (options.showTranslation && scene.translation ? 0.56 : 0.78));
    }

    result.push({
      index,
      surah: scene.surah,
      ayah: scene.ayah,
      startMs: cursor,
      endMs: cursor + durationMs,
      durationMs,
      arabicEndMs: Math.max(400, arabicEndMs),
    });
    cursor += durationMs;
  }

  return { scenes: result, totalDurationMs: cursor };
}

export interface ActiveSceneFrame {
  sceneIndex: number;
  localTimeMs: number;
  sceneProgress: number;
  /** 1 during the scene, fading smoothly to 0 over the last 450 ms. */
  fadeOutAlpha: number;
}

export function sceneAtTime(timeline: AnimatedTimeline, timeMs: number): ActiveSceneFrame | null {
  if (timeline.scenes.length === 0) return null;
  const clamped = Math.max(0, Math.min(timeMs, Math.max(0, timeline.totalDurationMs - 1)));
  const scene =
    timeline.scenes.find((entry) => clamped >= entry.startMs && clamped < entry.endMs) ??
    timeline.scenes[timeline.scenes.length - 1];

  const localTimeMs = Math.max(0, clamped - scene.startMs);
  const remaining = scene.durationMs - localTimeMs;
  const fadeOutAlpha = remaining < SCENE_FADE_OUT_MS ? Math.max(0, remaining / SCENE_FADE_OUT_MS) : 1;

  return {
    sceneIndex: scene.index,
    localTimeMs,
    sceneProgress: scene.durationMs > 0 ? Math.min(1, localTimeMs / scene.durationMs) : 1,
    fadeOutAlpha,
  };
}

/**
 * Per-word reveal opacity [0..1] in exact Arabic reading order (index 0 → N-1).
 * Never drops or reorders a word.
 */
export function wordRevealAlphas(
  wordCount: number,
  localTimeMs: number,
  arabicEndMs: number,
  wordTimings?: readonly WordTiming[] | null,
  followRecitation = false,
): number[] {
  if (wordCount <= 0) return [];
  const fadeMs = 240;

  if (followRecitation && wordTimings && wordTimings.length > 0) {
    return Array.from({ length: wordCount }, (_, index) => {
      const timing = wordTimings[Math.min(index, wordTimings.length - 1)];
      const start = timing ? timing[0] : (index / wordCount) * arabicEndMs;
      if (localTimeMs < start) return 0;
      return Math.min(1, (localTimeMs - start) / fadeMs);
    });
  }

  const startOffset = 180;
  const usable = Math.max(300, arabicEndMs - startOffset);
  const step = usable / wordCount;
  return Array.from({ length: wordCount }, (_, index) => {
    const start = startOffset + index * step;
    if (localTimeMs < start) return 0;
    return Math.min(1, (localTimeMs - start) / fadeMs);
  });
}

/** Translation appears after Arabic starts/settles, fading smoothly in over 420 ms. */
export function translationRevealAlpha(localTimeMs: number, arabicEndMs: number): number {
  const start = Math.max(350, arabicEndMs * 0.72);
  if (localTimeMs < start) return 0;
  return Math.min(1, (localTimeMs - start) / 420);
}
