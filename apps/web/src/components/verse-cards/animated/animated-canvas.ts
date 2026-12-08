import {
  translationRevealAlpha,
  wordRevealAlphas,
  type AnimatedMotion,
  type AnimatedTimeline,
} from "@/lib/verse-cards/animated-timing";
import {
  ARABIC_FONT_CSS,
  NOOR_HEIGHTS,
  NOOR_WIDTH,
  SITE_LABEL,
  TRANSLATION_FONT_CSS,
  type CardOptions,
} from "@/lib/verse-cards/card-types";
import { countArabicLetters, fitSize, roomFactor, toArabicDigits } from "@/lib/verse-cards/fit";
import { offsetToPixels } from "@/lib/verse-cards/text-positions";
import type { WordTiming } from "@/types/recitation-timing";

import { resolveLookTheme } from "./animated-themes";

export interface AnimatedSceneData {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
  translationLanguage: string;
  surahEn: string;
  surahAr: string;
  wordTimings: readonly WordTiming[] | null;
}

export interface LoadedAnimatedAssets {
  bgImage: HTMLImageElement | null;
  logo: HTMLImageElement | null;
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  let req = imageCache.get(src);
  if (!req) {
    req = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, req);
  }
  return req;
}

export async function preloadAnimatedAssets(lookId: string): Promise<LoadedAnimatedAssets> {
  const theme = resolveLookTheme(lookId);
  const [bgImage, logo] = await Promise.all([
    theme.bgImage ? loadImage(theme.bgImage) : Promise.resolve(null),
    loadImage(theme.logoPath),
  ]);
  return { bgImage, logo };
}

function resolveCssVarFont(css: string | null, fallback: string): string {
  if (!css) return fallback;
  if (typeof document === "undefined") return fallback;
  const resolved = css.replace(/var\((--[^,)]+)\)/g, (_, name: string) => {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  });
  return resolved;
}

function wrapLines(ctx: CanvasRenderingContext2D, words: readonly string[], maxWidth: number): { words: string[]; indices: number[] }[] {
  const lines: { words: string[]; indices: number[] }[] = [];
  let currentWords: string[] = [];
  let currentIndices: number[] = [];

  for (let i = 0; i < words.length; i++) {
    const candidate = currentWords.length > 0 ? `${currentWords.join(" ")} ${words[i]}` : words[i];
    if (currentWords.length > 0 && ctx.measureText(candidate).width > maxWidth) {
      lines.push({ words: currentWords, indices: currentIndices });
      currentWords = [words[i]];
      currentIndices = [i];
    } else {
      currentWords.push(words[i]);
      currentIndices.push(i);
    }
  }
  if (currentWords.length > 0) lines.push({ words: currentWords, indices: currentIndices });
  return lines;
}

export interface DrawFrameParams {
  scene: AnimatedSceneData;
  sceneIndex: number;
  timeline: AnimatedTimeline;
  localTimeMs: number;
  fadeOutAlpha: number;
  look: string;
  motion: AnimatedMotion;
  options: CardOptions;
  followRecitation: boolean;
  reciterCredit: string | null;
  assets: LoadedAnimatedAssets;
}

export function drawAnimatedFrame(ctx: CanvasRenderingContext2D, params: DrawFrameParams) {
  const { scene, sceneIndex, timeline, localTimeMs, fadeOutAlpha, look, motion, options, followRecitation, reciterCredit, assets } =
    params;
  const theme = resolveLookTheme(look);
  const width = NOOR_WIDTH;
  const height = NOOR_HEIGHTS[options.ratio];

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Background
  if (theme.bgGradient) {
    const grad = ctx.createLinearGradient(0, 0, width * 0.4, height);
    grad.addColorStop(0, theme.bgGradient[0]);
    grad.addColorStop(1, theme.bgGradient[1]);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = theme.bg;
  }
  ctx.fillRect(0, 0, width, height);

  if (assets.bgImage && assets.bgImage.naturalWidth > 0) {
    const imgRatio = assets.bgImage.naturalWidth / assets.bgImage.naturalHeight;
    const canvasRatio = width / height;
    let drawW = width;
    let drawH = height;
    let dx = 0;
    let dy = 0;
    if (imgRatio > canvasRatio) {
      drawW = height * imgRatio;
      dx = (width - drawW) / 2;
    } else {
      drawH = width / imgRatio;
      dy = (height - drawH) / 2;
    }
    ctx.drawImage(assets.bgImage, dx, dy, drawW, drawH);
  }

  if (theme.meshStops) {
    for (const stop of theme.meshStops) {
      const grad = ctx.createRadialGradient(
        stop.x * width,
        stop.y * height,
        0,
        stop.x * width,
        stop.y * height,
        stop.r * Math.max(width, height),
      );
      grad.addColorStop(0, stop.color);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  if (theme.overlayGradient) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, theme.overlayGradient[0]);
    grad.addColorStop(0.5, "rgba(0,0,0,0)");
    grad.addColorStop(1, theme.overlayGradient[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Top progress segments (one per scene)
  const segCount = Math.max(1, timeline.scenes.length);
  const segPadX = 64;
  const segGap = 12;
  const segY = 52;
  const segH = 8;
  const segW = (width - segPadX * 2 - segGap * (segCount - 1)) / segCount;
  const activeTimeline = timeline.scenes[sceneIndex];
  const sceneProg = activeTimeline && activeTimeline.durationMs > 0 ? Math.min(1, localTimeMs / activeTimeline.durationMs) : 1;

  for (let i = 0; i < segCount; i++) {
    const x = segPadX + i * (segW + segGap);
    ctx.fillStyle = theme.progressTrack;
    ctx.beginPath();
    ctx.roundRect(x, segY, segW, segH, 4);
    ctx.fill();

    const fillRatio = i < sceneIndex ? 1 : i === sceneIndex ? sceneProg : 0;
    if (fillRatio > 0) {
      ctx.fillStyle = theme.accentColor;
      ctx.beginPath();
      ctx.roundRect(x, segY, Math.max(8, segW * fillRatio), segH, 4);
      ctx.fill();
    }
  }

  // Fonts & sizing (spec §3)
  const room = roomFactor(height);
  const letters = countArabicLetters(scene.arabic);
  const showTr = options.showTranslation && !!scene.translation;
  const arSize = Math.round(
    fitSize(letters, 106 * (showTr ? 0.84 : 1) * room, 48, 30) * options.textScale,
  );
  const trSize = Math.round(
    fitSize(scene.translation.length, 40 * room, 24, 90) * (scene.translationLanguage === "bn" ? 0.94 : 1) * options.textScale,
  );

  const arabicFamily = resolveCssVarFont(ARABIC_FONT_CSS[options.arabicFont], "Amiri Quran, Amiri, serif");
  const trFamily = resolveCssVarFont(TRANSLATION_FONT_CSS[options.translationFont], "Inter, system-ui, sans-serif");
  const uiFamily = "Inter, system-ui, sans-serif";

  // 3. Reference / Surah pill (movable)
  if (options.showSurah) {
    const refOffset = offsetToPixels(options.offsets.reference, width, height);
    const pillY = 128 + refOffset.dy;
    const pillCenterX = width / 2 + refOffset.dx;
    const refLabel = `${scene.surahEn} · ${scene.surah}:${scene.ayah}`;
    ctx.save();
    ctx.globalAlpha = fadeOutAlpha;
    ctx.font = `600 24px ${uiFamily}`;
    const textW = ctx.measureText(refLabel).width;
    const pillW = textW + 56;
    const pillH = 54;
    ctx.fillStyle = theme.pillBg;
    ctx.strokeStyle = theme.pillBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pillCenterX - pillW / 2, pillY - pillH / 2, pillW, pillH, 27);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.accentColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(refLabel, pillCenterX, pillY + 1);
    ctx.restore();
  }

  // 4. Arabic block (exact words in reading order, right-to-left, movable)
  const arOffset = offsetToPixels(options.offsets.arabic, width, height);
  const maxTextW = width - 160;
  const rawWords = scene.arabic.trim().split(/\s+/).filter(Boolean);
  const displayWords = options.showMarker ? [...rawWords, `﴿${toArabicDigits(scene.ayah)}﴾`] : rawWords;

  ctx.font = `${arSize}px ${arabicFamily}`;
  const arLines = wrapLines(ctx, displayWords, maxTextW);
  const arLineH = Math.round(arSize * 1.85);
  const arBlockH = arLines.length * arLineH;

  // Measure translation height so Arabic + translation centre cleanly together
  let trLines: string[] = [];
  const trLineH = Math.round(trSize * (scene.translationLanguage === "bn" ? 1.6 : 1.42));
  if (showTr) {
    ctx.font = `400 ${trSize}px ${trFamily}`;
    trLines = wrapLines(ctx, scene.translation.trim().split(/\s+/).filter(Boolean), width - 200).map((l) => l.words.join(" "));
  }
  const trBlockH = showTr ? trLines.length * trLineH : 0;
  const gap = showTr ? 44 : 0;
  const totalContentH = arBlockH + gap + trBlockH;
  const contentStartY = Math.max(210, (height - totalContentH) / 2);

  const arabicEndMs = activeTimeline?.arabicEndMs ?? 1500;
  const wholeArabicAlpha = Math.min(1, Math.max(0, (localTimeMs - 140) / 550));
  const perWordAlphas =
    motion === "word"
      ? wordRevealAlphas(displayWords.length, localTimeMs, arabicEndMs, scene.wordTimings, followRecitation)
      : displayWords.map(() => wholeArabicAlpha);

  const riseY = motion === "rise" ? (1 - wholeArabicAlpha) * 34 : 0;
  const blurPx = motion === "ink" ? (1 - wholeArabicAlpha) * 14 : 0;

  ctx.save();
  ctx.font = `${arSize}px ${arabicFamily}`;
  ctx.fillStyle = theme.arabicColor;
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  if (blurPx > 0.2) ctx.filter = `blur(${blurPx.toFixed(1)}px)`;

  for (let lineIdx = 0; lineIdx < arLines.length; lineIdx++) {
    const line = arLines[lineIdx];
    const y = contentStartY + lineIdx * arLineH + arLineH / 2 + arOffset.dy + riseY;
    const spaceW = ctx.measureText(" ").width;
    const wordWidths = line.words.map((w) => ctx.measureText(w).width);
    const totalLineW = wordWidths.reduce((s, w) => s + w, 0) + spaceW * Math.max(0, line.words.length - 1);

    // Draw right-to-left starting from the right edge of the centred line so word 0 is rightmost!
    let cursorX = width / 2 + arOffset.dx + totalLineW / 2;
    ctx.textAlign = "right";
    for (let i = 0; i < line.words.length; i++) {
      const wordIdx = line.indices[i];
      const alpha = (perWordAlphas[wordIdx] ?? 1) * fadeOutAlpha;
      if (alpha > 0.01) {
        ctx.globalAlpha = alpha;
        const wordRise = motion === "word" ? (1 - (perWordAlphas[wordIdx] ?? 1)) * 14 : 0;
        ctx.fillText(line.words[i], cursorX, y + wordRise);
      }
      cursorX -= wordWidths[i] + spaceW;
    }
  }
  ctx.restore();

  // 5. Translation block (appears after Arabic, movable)
  if (showTr && trLines.length > 0) {
    const trOffset = offsetToPixels(options.offsets.translation, width, height);
    const trAlpha = translationRevealAlpha(localTimeMs, arabicEndMs) * fadeOutAlpha;
    const trRise = motion === "rise" ? (1 - translationRevealAlpha(localTimeMs, arabicEndMs)) * 24 : 0;
    const trBlur = motion === "ink" ? (1 - translationRevealAlpha(localTimeMs, arabicEndMs)) * 10 : 0;

    if (trAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = trAlpha;
      ctx.font = `400 ${trSize}px ${trFamily}`;
      ctx.fillStyle = theme.translationColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (trBlur > 0.2) ctx.filter = `blur(${trBlur.toFixed(1)}px)`;

      const trStartY = contentStartY + arBlockH + gap;
      for (let i = 0; i < trLines.length; i++) {
        ctx.fillText(trLines[i], width / 2 + trOffset.dx, trStartY + i * trLineH + trLineH / 2 + trOffset.dy + trRise);
      }
      ctx.restore();
    }
  }

  // 6. Footer: Noor logo + learnquranwithai.org + optional reciter credit
  ctx.save();
  ctx.font = `600 24px ${uiFamily}`;
  ctx.fillStyle = theme.mutedColor;
  ctx.textBaseline = "middle";
  const footerY = height - (reciterCredit ? 96 : 72);
  const labelW = ctx.measureText(SITE_LABEL).width;
  const logoW = assets.logo ? 30 : 0;
  const logoGap = assets.logo ? 12 : 0;
  const totalFooterW = logoW + logoGap + labelW;
  const footerStartX = (width - totalFooterW) / 2;

  if (assets.logo) {
    ctx.drawImage(assets.logo, footerStartX, footerY - 19, 30, 38);
  }
  ctx.textAlign = "left";
  ctx.fillText(SITE_LABEL, footerStartX + logoW + logoGap, footerY);

  if (reciterCredit) {
    ctx.font = `500 20px ${uiFamily}`;
    ctx.globalAlpha = 0.78;
    ctx.textAlign = "center";
    ctx.fillText(reciterCredit, width / 2, height - 48);
  }
  ctx.restore();

  ctx.restore();
}
