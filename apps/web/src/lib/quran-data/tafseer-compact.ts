import type { Tafseer } from "@/types/quran";

/** One commentary covering ayahFrom..ayahTo, as it is stored. */
export interface TafseerRange extends Omit<Tafseer, "ayahNumber"> {
  ayahFrom: number;
  ayahTo: number;
}

/**
 * A commentary often covers several ayat (e.g. 2:6–7). The reader looks
 * tafseer up per ayah, but sending it per ayah would repeat the same text
 * for each one, so a whole surah travels (and is stored offline) as ranges.
 * Consecutive ayat with the same text become one range. O(n).
 */
export function compactTafseer(list: Tafseer[]): TafseerRange[] {
  const ranges: TafseerRange[] = [];

  for (const { ayahNumber, ...entry } of list) {
    const last = ranges.at(-1);
    const continuesLast =
      last &&
      last.ayahTo === ayahNumber - 1 &&
      last.sourceName === entry.sourceName &&
      last.paragraphs.length === entry.paragraphs.length &&
      last.paragraphs.every((paragraph, index) => paragraph === entry.paragraphs[index]);

    if (continuesLast) last.ayahTo = ayahNumber;
    else ranges.push({ ...entry, ayahFrom: ayahNumber, ayahTo: ayahNumber });
  }

  return ranges;
}

/** The reader's lookup: ayah number → its tafseer. */
export function tafseerByAyah(ranges: TafseerRange[]): Map<number, Tafseer> {
  const byAyah = new Map<number, Tafseer>();

  for (const { ayahFrom, ayahTo, ...entry } of ranges) {
    for (let ayahNumber = ayahFrom; ayahNumber <= ayahTo; ayahNumber += 1) {
      byAyah.set(ayahNumber, { ...entry, ayahNumber });
    }
  }

  return byAyah;
}
