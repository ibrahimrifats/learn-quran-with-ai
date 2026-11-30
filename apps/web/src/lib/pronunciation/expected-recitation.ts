import type { PronunciationSessionOptions, WordPosition } from "@/types/pronunciation";

/** One displayed word and the slice of expected sound units it owns. */
export interface ExpectedWord extends WordPosition {
  unitStart: number;
  unitEnd: number;
}

export interface ExpectedRecitation {
  units: number[];
  words: ExpectedWord[];
}

/** The model's expected units for one ayah (`model.reference.units()`). */
export interface AyahUnitTable {
  units: number[];
  words: number[];
  wordCount: number;
}

/**
 * The model counts words its own way, and the displayed text can differ
 * (a pause mark written as its own word, for example). Equal counts map one
 * to one; otherwise words are spread proportionally so every sound still
 * lands on a nearby displayed word.
 */
export function mapModelWordToDisplayWord(
  modelWord: number,
  modelWordCount: number,
  displayWordCount: number,
) {
  if (modelWordCount === displayWordCount) return modelWord;

  const scaled = Math.floor((modelWord * displayWordCount) / Math.max(1, modelWordCount));
  return Math.min(displayWordCount - 1, Math.max(0, scaled));
}

/**
 * Builds the sound sequence the learner should produce from `startAt` to the
 * end of the surah. Word bars and blanks are dropped: word edges come from the
 * table's word index instead, which keeps the judge independent of whether the
 * decoder emits word bars.
 */
export function assembleExpectedRecitation(
  tables: AyahUnitTable[],
  options: Pick<PronunciationSessionOptions, "ayatWords" | "startAt">,
  ignoredUnits: ReadonlySet<number>,
): ExpectedRecitation {
  const { ayatWords, startAt } = options;

  const units: number[] = [];
  const words: ExpectedWord[] = [];

  tables.forEach((table, offset) => {
    const ayahIndex = startAt.ayahIndex + offset;
    const displayWordCount = ayatWords[ayahIndex]?.length ?? 0;
    if (displayWordCount === 0) return;

    const unitsByDisplayWord = groupUnitsByDisplayWord(table, displayWordCount, ignoredUnits);
    const firstWord = offset === 0 ? startAt.wordIndex : 0;

    for (let wordIndex = firstWord; wordIndex < displayWordCount; wordIndex += 1) {
      const wordUnits = unitsByDisplayWord[wordIndex];

      words.push({
        ayahIndex,
        wordIndex,
        unitStart: units.length,
        unitEnd: units.length + wordUnits.length,
      });

      units.push(...wordUnits);
    }
  });

  return { units, words };
}

function groupUnitsByDisplayWord(
  table: AyahUnitTable,
  displayWordCount: number,
  ignoredUnits: ReadonlySet<number>,
) {
  const grouped = Array.from({ length: displayWordCount }, () => [] as number[]);

  // Word numbers may start at 0 or 1 depending on the build; normalise to 0.
  const firstModelWord = table.words.length ? Math.min(...table.words) : 0;

  table.units.forEach((unit, position) => {
    if (ignoredUnits.has(unit)) return;

    const modelWord = (table.words[position] ?? firstModelWord) - firstModelWord;
    const displayWord = mapModelWordToDisplayWord(modelWord, table.wordCount, displayWordCount);

    grouped[displayWord].push(unit);
  });

  return grouped;
}
