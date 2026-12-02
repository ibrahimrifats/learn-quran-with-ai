/**
 * Where ayah recitation audio comes from: one MP3 per ayah, named SSSAAA.mp3
 * (surah and ayah, each padded to 3 digits), the layout EveryAyah.com uses.
 *
 * Swap the reciter or self-host the files by setting
 * NEXT_PUBLIC_RECITATION_BASE_URL; no code change is needed.
 */
const DEFAULT_BASE_URL = "https://everyayah.com/data/Alafasy_128kbps";

const baseUrl = (process.env.NEXT_PUBLIC_RECITATION_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

const pad3 = (value: number) => String(value).padStart(3, "0");

export function ayahAudioUrl(surah: number, ayah: number) {
  return `${baseUrl}/${pad3(surah)}${pad3(ayah)}.mp3`;
}
