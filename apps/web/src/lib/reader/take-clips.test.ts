import { describe, expect, it } from "vitest";

import type { WordResult } from "@/types/pronunciation";

import { CLIP_PADDING_SECONDS, ayahClips, fullTakeSegments, segmentsSeconds, type TakeRecording } from "./take-clips";

const word = (ayahIndex: number, wordIndex: number, fromMs: number, toMs: number): WordResult => ({
  ayahIndex,
  wordIndex,
  status: "correct",
  durationSeconds: (toMs - fromMs) / 1000,
  heardFromMs: fromMs,
  heardToMs: toMs,
});

const recording = (url: string, startedAt: number, durationSeconds: number): TakeRecording => ({
  url,
  startedAt,
  durationSeconds,
});

describe("ayahClips", () => {
  it("cuts each ayah out of the recording with padding", () => {
    const take = [recording("a", 1000, 20)];
    const clips = ayahClips([word(0, 0, 2000, 2500), word(0, 1, 2500, 3000), word(1, 0, 4000, 5000)], take);

    expect(clips.get(0)).toEqual({ url: "a", fromSeconds: 1 - CLIP_PADDING_SECONDS, toSeconds: 2 + CLIP_PADDING_SECONDS });
    expect(clips.get(1)?.fromSeconds).toBeCloseTo(3 - CLIP_PADDING_SECONDS);
  });

  it("clamps to the recording's edges", () => {
    const clips = ayahClips([word(0, 0, 1000, 1900)], [recording("a", 1000, 1)]);

    expect(clips.get(0)).toEqual({ url: "a", fromSeconds: 0, toSeconds: 1 });
  });

  it("uses the recording holding the ayah's last word after Stop and Continue", () => {
    const take = [recording("first", 0, 5), recording("second", 10_000, 5)];
    const clips = ayahClips([word(0, 0, 3000, 4000), word(0, 1, 11_000, 12_000)], take);

    expect(clips.get(0)?.url).toBe("second");
    expect(clips.get(0)?.fromSeconds).toBeCloseTo(1 - CLIP_PADDING_SECONDS);
  });

  it("skips words with no time and words outside every recording", () => {
    const untimed: WordResult = { ayahIndex: 0, wordIndex: 0, status: "correct", durationSeconds: 1 };
    const clips = ayahClips([untimed, word(1, 0, 60_000, 61_000)], [recording("a", 0, 5)]);

    expect(clips.size).toBe(0);
  });

  it("returns nothing without recordings", () => {
    expect(ayahClips([word(0, 0, 0, 1000)], []).size).toBe(0);
  });
});

describe("fullTakeSegments", () => {
  it("plays every recording in order and sums their length", () => {
    const segments = fullTakeSegments([recording("a", 0, 4), recording("b", 9000, 6)]);

    expect(segments.map((segment) => segment.url)).toEqual(["a", "b"]);
    expect(segmentsSeconds(segments)).toBe(10);
  });
});
