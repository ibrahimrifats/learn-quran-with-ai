import { describe, expect, it } from "vitest";

import {
  buildTimeline,
  paceMultiplier,
  SCENE_FADE_OUT_MS,
  sceneAtTime,
  smartSceneDurationMs,
  wordRevealAlphas,
} from "./animated-timing";
import { hasBoxCollision } from "./card-overflow";
import { parseCardReference } from "./card-reference";
import { countArabicLetters, fitSize, roomFactor, toArabicDigits } from "./fit";
import { muxMp4 } from "./mp4-muxer";
import { escapeHtml, renderTemplate, scopeSvgIds } from "./template-engine";
import {
  clampOffset,
  DEFAULT_TEXT_OFFSETS,
  hasCustomOffsets,
  nudgeOffset,
  offsetToPixels,
  snapToCenter,
} from "./text-positions";

describe("fit (spec §3)", () => {
  it("counts letters only, not harakat, tatweel or spaces", () => {
    // فَإِنَّ مَعَ الْعُسْرِ يُسْرًا: the design's own sample has 14 letters.
    expect(countArabicLetters("فَإِنَّ مَعَ الْعُسْرِ يُسْرًا")).toBe(14);
  });

  it("matches the design's numbers for card 01 and keeps sizes in range", () => {
    // Card 01: arMax 120, arMin 55, arRef 30, with translation ×0.84, at 4:5 (room 1).
    expect(fitSize(14, 120 * 0.84 * roomFactor(1350), 55, 30)).toBe(101);
    expect(fitSize(1000, 120, 55, 30)).toBe(55);
    expect(fitSize(1, 120, 55, 30)).toBe(120);
  });

  it("gives tall cards more room and square ones less", () => {
    expect(roomFactor(1920)).toBe(1.12);
    expect(roomFactor(1080)).toBe(0.82);
  });

  it("writes the marker in Arabic-Indic digits", () => {
    expect(toArabicDigits(286)).toBe("٢٨٦");
  });
});

describe("template engine", () => {
  it("fills values, escaped", () => {
    expect(renderTemplate("<p>{{a}}</p>", { a: '<img onerror="x">' })).toBe("<p>&lt;img onerror=&quot;x&quot;&gt;</p>");
    expect(escapeHtml("a & b")).toBe("a &amp; b");
  });

  it("keeps or drops sc-if blocks, nested ones too", () => {
    const template = '<sc-if value="{{ outer }}" hint-placeholder-val="{{ true }}">A<sc-if value="{{ inner }}">B</sc-if></sc-if>';
    expect(renderTemplate(template, { outer: true, inner: false })).toBe("A");
    expect(renderTemplate(template, { outer: true, inner: true })).toBe("AB");
    expect(renderTemplate(template, { outer: false, inner: true })).toBe("");
  });

  it("refuses a missing value instead of printing a placeholder", () => {
    expect(() => renderTemplate("{{missing}}", {})).toThrow(/missing/);
  });

  it("makes SVG ids unique per card, references included", () => {
    expect(scopeSvgIds('<linearGradient id="g"/><rect fill="url(#g)"/><use href="#g"/>', "c1")).toBe(
      '<linearGradient id="g-c1"/><rect fill="url(#g-c1)"/><use href="#g-c1"/>',
    );
  });
});

describe("card overflow detection", () => {
  const bounds = { left: 0, top: 0, right: 432, bottom: 540 };

  it("detects a translation overlapping an absolute footer", () => {
    const arabic = { left: 32, top: 100, right: 400, bottom: 320 };
    const translation = { left: 32, top: 340, right: 400, bottom: 510 };
    const footer = { left: 32, top: 490, right: 400, bottom: 520 };
    expect(hasBoxCollision([arabic, translation, footer], bounds)).toBe(true);
  });

  it("detects text leaving card bounds", () => {
    const overflowing = { left: 32, top: 100, right: 400, bottom: 550 };
    expect(hasBoxCollision([overflowing], bounds)).toBe(true);
  });

  it("passes when blocks stay inside bounds without overlapping", () => {
    const arabic = { left: 32, top: 80, right: 400, bottom: 260 };
    const translation = { left: 32, top: 280, right: 400, bottom: 440 };
    const footer = { left: 32, top: 490, right: 400, bottom: 520 };
    expect(hasBoxCollision([arabic, translation, footer], bounds)).toBe(false);
  });
});

describe("parseCardReference", () => {
  const ayahCount = (surah: number) => (surah === 2 ? 286 : surah === 94 ? 8 : undefined);

  it("accepts a real ayah only", () => {
    expect(parseCardReference("2:255", ayahCount)).toEqual({ surah: 2, ayah: 255 });
    expect(parseCardReference("94:9", ayahCount)).toBeNull();
    expect(parseCardReference("200:1", ayahCount)).toBeNull();
    expect(parseCardReference("2:255<script>", ayahCount)).toBeNull();
    expect(parseCardReference(null, ayahCount)).toBeNull();
  });
});

describe("animated timing and sequencing (spec §9)", () => {
  it("computes smart duration with spec §9 formula, pace multipliers, clamp and 0.1s rounding", () => {
    // 14 Arabic letters + 6 translation words: 1400 + 14*120 + 6*170 = 4100 ms at pace 1.
    const arabic = "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا";
    const tr = "For indeed, with hardship comes ease.";
    expect(smartSceneDurationMs(arabic, tr, paceMultiplier("balanced"))).toBe(4100);
    expect(smartSceneDurationMs(arabic, tr, paceMultiplier("slow"))).toBe(5500);
    expect(smartSceneDurationMs(arabic, tr, paceMultiplier("fast"))).toBe(3100);
    // Clamped to [2600, 9000]
    expect(smartSceneDurationMs("ق", "", paceMultiplier("fast"))).toBe(2600);
    expect(smartSceneDurationMs("ا".repeat(200), "word ".repeat(60), paceMultiplier("slow"))).toBe(9000);
  });

  it("sequences multiple ayat and fades out over the last 450 ms of each scene", () => {
    const timeline = buildTimeline(
      [
        { surah: 94, ayah: 5, arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا", translation: "With hardship comes ease." },
        { surah: 94, ayah: 6, arabic: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", translation: "Indeed, with hardship comes ease." },
      ],
      { pace: "balanced", followRecitation: false, showTranslation: true },
    );

    expect(timeline.scenes).toHaveLength(2);
    expect(timeline.scenes[0].startMs).toBe(0);
    expect(timeline.scenes[1].startMs).toBe(timeline.scenes[0].endMs);
    expect(timeline.totalDurationMs).toBe(timeline.scenes[1].endMs);

    const midFirst = sceneAtTime(timeline, 1000);
    expect(midFirst?.sceneIndex).toBe(0);
    expect(midFirst?.fadeOutAlpha).toBe(1);

    const tailFirst = sceneAtTime(timeline, timeline.scenes[0].endMs - SCENE_FADE_OUT_MS / 2);
    expect(tailFirst?.sceneIndex).toBe(0);
    expect(tailFirst?.fadeOutAlpha).toBeCloseTo(0.5, 2);

    const second = sceneAtTime(timeline, timeline.scenes[1].startMs + 200);
    expect(second?.sceneIndex).toBe(1);
  });

  it("uses recitation word timings in reading order when followRecitation is on", () => {
    const timings: [number, number][] = [
      [0, 500],
      [500, 1100],
      [1100, 1900],
      [1900, 2800],
    ];
    const timeline = buildTimeline(
      [{ surah: 94, ayah: 5, arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا", translation: "Ease", wordTimings: timings }],
      { pace: "balanced", followRecitation: true, showTranslation: true },
    );
    expect(timeline.scenes[0].durationMs).toBeGreaterThanOrEqual(2800 + SCENE_FADE_OUT_MS);

    const alphas = wordRevealAlphas(4, 1200, timeline.scenes[0].arabicEndMs, timings, true);
    expect(alphas[0]).toBe(1);
    expect(alphas[1]).toBe(1);
    expect(alphas[2]).toBeGreaterThan(0);
    expect(alphas[3]).toBe(0);
  });
});

describe("movable text offsets and export mapping", () => {
  it("clamps, snaps to centre, nudges via keyboard, and maps fractions to export pixels", () => {
    expect(clampOffset(0.9, -0.9)).toEqual({ x: 0.4, y: -0.4 });
    expect(snapToCenter({ x: 0.01, y: 0.1 })).toEqual({ offset: { x: 0, y: 0.1 }, snappedX: true, snappedY: false });
    expect(nudgeOffset({ x: 0, y: 0 }, "ArrowRight", false)).toEqual({ x: 0.01, y: 0 });
    expect(nudgeOffset({ x: 0, y: 0 }, "ArrowUp", true)).toEqual({ x: 0, y: -0.04 });

    // Fractional offsets map proportionally across 4:5 and 9:16 exports.
    expect(offsetToPixels({ x: 0.1, y: -0.1 }, 1080, 1350)).toEqual({ dx: 108, dy: -135 });
    expect(offsetToPixels({ x: 0.1, y: -0.1 }, 1080, 1920)).toEqual({ dx: 108, dy: -192 });

    expect(hasCustomOffsets(DEFAULT_TEXT_OFFSETS)).toBe(false);
    expect(hasCustomOffsets({ ...DEFAULT_TEXT_OFFSETS, arabic: { x: 0.05, y: 0 } })).toBe(true);
  });
});

describe("MP4 muxer", () => {
  it("produces a valid fast-start ftyp + moov + mdat container with video and audio tracks", () => {
    const bytes = muxMp4(
      {
        width: 1080,
        height: 1920,
        videoDescription: new Uint8Array([1, 0x42, 0, 0x28, 0xff, 0xe1, 0, 1, 0x67, 1, 0, 1, 0x68]),
        audio: { sampleRate: 48_000, channelCount: 2, description: new Uint8Array([0x11, 0x90]) },
      },
      [{ data: new Uint8Array([0, 0, 0, 2, 0x65, 0x88]), timestampUs: 0, durationUs: 33_333, isKeyframe: true }],
      [{ data: new Uint8Array([0xde, 0xad, 0xbe, 0xef]), timestampUs: 0, durationUs: 21_333 }],
    );

    const ascii = new TextDecoder("latin1").decode(bytes);
    expect(ascii.slice(4, 8)).toBe("ftyp");
    expect(ascii.indexOf("moov")).toBeGreaterThan(8);
    expect(ascii.indexOf("mdat")).toBeGreaterThan(ascii.indexOf("moov"));
    expect(ascii).toContain("avc1");
    expect(ascii).toContain("mp4a");
  });
});
