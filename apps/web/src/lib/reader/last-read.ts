import { createLocalJsonStore } from "@/lib/storage/local-json-store";

/** Where the reader last was, for "Continue reading". On this device only. */
export interface LastRead {
  v: 1;
  surah: number;
  ayah: number;
  at: number;
}

const isPositiveInt = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

export function parseLastRead(raw: unknown): LastRead | null {
  if (typeof raw !== "object" || raw === null) return null;
  const data = raw as Partial<LastRead>;
  if (data.v !== 1 || !isPositiveInt(data.surah) || !isPositiveInt(data.ayah) || typeof data.at !== "number") return null;
  return { v: 1, surah: data.surah, ayah: data.ayah, at: data.at };
}

/** `null` until the reader has opened a surah on this device. */
export const lastReadStore = createLocalJsonStore<LastRead | null>("noor-last-read", null, parseLastRead);
