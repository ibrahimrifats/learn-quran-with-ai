import type { WordResult } from "@/types/pronunciation";

/** One finished recording of the learner (one per Start…Stop). Kept in memory only. */
export interface TakeRecording {
  url: string;
  /** performance.now() when recording began, the same clock as WordResult.heardFromMs. */
  startedAt: number;
  durationSeconds: number;
}

/** A stretch of one recording to play. */
export interface PlaybackSegment {
  url: string;
  fromSeconds: number;
  toSeconds: number;
}

/** Breathing room around an ayah, so its first and last sounds are not cut off. */
export const CLIP_PADDING_SECONDS = 0.4;

/** A word judged this long after a recording ended still belongs to it (the model lags the voice). */
const LATE_RESULT_MS = 3000;

function recordingIndexAt(timeMs: number, recordings: TakeRecording[]) {
  for (let index = recordings.length - 1; index >= 0; index -= 1) {
    const recording = recordings[index];
    const endMs = recording.startedAt + recording.durationSeconds * 1000;

    if (timeMs >= recording.startedAt - LATE_RESULT_MS && timeMs <= endMs + LATE_RESULT_MS) return index;
  }

  return null;
}

/**
 * Where each ayah is in the learner's recordings: one segment per ayah index,
 * or none when it was not read (or the recording failed).
 *
 * An ayah read across a Stop and a Continue is in two recordings; its clip is
 * the part in the recording that holds its last word.
 *
 * Cost: O(r · k) for r results and k recordings (k is almost always 1–3).
 */
export function ayahClips(results: WordResult[], recordings: TakeRecording[]): Map<number, PlaybackSegment> {
  const clips = new Map<number, PlaybackSegment>();
  if (recordings.length === 0) return clips;

  const byAyah = new Map<number, WordResult[]>();
  for (const result of results) {
    if (result.heardFromMs === undefined || result.heardToMs === undefined) continue;
    byAyah.set(result.ayahIndex, [...(byAyah.get(result.ayahIndex) ?? []), result]);
  }

  for (const [ayahIndex, ayahResults] of byAyah) {
    const last = ayahResults[ayahResults.length - 1];
    const recordingIndex = recordingIndexAt(last.heardToMs!, recordings);
    if (recordingIndex === null) continue;

    const recording = recordings[recordingIndex];
    const inRecording = ayahResults.filter((result) => recordingIndexAt(result.heardToMs!, recordings) === recordingIndex);

    const fromMs = Math.min(...inRecording.map((result) => result.heardFromMs!));
    const toMs = Math.max(...inRecording.map((result) => result.heardToMs!));

    const fromSeconds = Math.max(0, (fromMs - recording.startedAt) / 1000 - CLIP_PADDING_SECONDS);
    const toSeconds = Math.min(recording.durationSeconds, (toMs - recording.startedAt) / 1000 + CLIP_PADDING_SECONDS);

    if (toSeconds > fromSeconds) clips.set(ayahIndex, { url: recording.url, fromSeconds, toSeconds });
  }

  return clips;
}

/** Every recording, start to end, in the order it was made. */
export function fullTakeSegments(recordings: TakeRecording[]): PlaybackSegment[] {
  return recordings.map((recording) => ({ url: recording.url, fromSeconds: 0, toSeconds: recording.durationSeconds }));
}

export function segmentsSeconds(segments: PlaybackSegment[]) {
  return segments.reduce((total, segment) => total + (segment.toSeconds - segment.fromSeconds), 0);
}
