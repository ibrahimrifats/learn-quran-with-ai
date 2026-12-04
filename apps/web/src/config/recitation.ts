/**
 * Where ayah recitation audio comes from: one MP3 per ayah, named SSSAAA.mp3
 * (surah and ayah, each padded to 3 digits), the layout EveryAyah.com uses.
 *
 * Swap the reciter or self-host the files by setting
 * NEXT_PUBLIC_RECITATION_BASE_URL; no code change is needed.
 *
 * NEXT_PUBLIC_RECITATION_FALLBACK_URL is an optional backup copy with the
 * same layout (our own server). It is used only when the primary fails to
 * load, so EveryAyah stays the source readers normally get.
 */
const DEFAULT_BASE_URL = "https://everyayah.com/data/Alafasy_128kbps";

const trimSlashes = (url: string) => url.replace(/\/+$/, "");

const baseUrl = trimSlashes(process.env.NEXT_PUBLIC_RECITATION_BASE_URL || DEFAULT_BASE_URL);
const fallbackBaseUrl = trimSlashes(process.env.NEXT_PUBLIC_RECITATION_FALLBACK_URL ?? "");

const pad3 = (value: number) => String(value).padStart(3, "0");

const fileName = (surah: number, ayah: number) => `${pad3(surah)}${pad3(ayah)}.mp3`;

export function ayahAudioUrl(surah: number, ayah: number) {
  return `${baseUrl}/${fileName(surah, ayah)}`;
}

/** Where to try, in order: the primary, then the backup when one is set. */
export function ayahAudioSources(surah: number, ayah: number) {
  const sources = [ayahAudioUrl(surah, ayah)];
  if (fallbackBaseUrl && fallbackBaseUrl !== baseUrl) sources.push(`${fallbackBaseUrl}/${fileName(surah, ayah)}`);
  return sources;
}
