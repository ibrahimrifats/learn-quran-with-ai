import type { WordResult, WordStatus } from "@/types/pronunciation";

import type { ExpectedRecitation, ExpectedWord } from "./expected-recitation";
import { alignToExpected, createAlignmentScratch, type SequenceAlignment } from "./sequence-alignment";

/** A sound the model heard, already stripped of blanks and word bars. */
export interface HeardToken {
  id: number;
  firstMs: number;
  lastMs: number;
  confidence: number | null;
}

export interface JudgeSettings {
  windowUnits: number;
  maxPendingTokens: number;
  wrongWordErrorRatio: number;
  lowConfidence: number;
}

export interface HeardUpdate {
  /** The heard sounds of the take so far, in order, from sound number `offset` on. */
  tokens: HeardToken[];

  /**
   * Sounds before this were already used up and forgotten by the decoder, so
   * memory stays bounded. Never more than `consumedTokenCount`. Default 0.
   */
  offset?: number;

  /** How many leading tokens of the take (counted from its start) the model will no longer change. */
  settledCount: number;

  isFinal: boolean;
}

/**
 * Turns the model's streaming output into one verdict per displayed word.
 *
 * The model only reports what it heard; this class decides what that means.
 * On every update it aligns the not-yet-judged sounds against a window of the
 * expected sounds, then reports each word whose sounds are settled and that
 * the reader has clearly moved past. Judged words are never revisited, so
 * the work per update stays bounded however long the take is.
 */
export class RecitationJudge {
  private unitCursor = 0;
  private wordCursor = 0;
  private consumedTokens = 0;
  private previousWordEndMs: number | null = null;
  /** The alignment's tables, reused across updates instead of about 1.2 MB of new garbage per chunk. */
  private readonly scratch = createAlignmentScratch();

  constructor(
    private readonly expected: ExpectedRecitation,
    private readonly settings: JudgeSettings,
  ) {}

  get isComplete() {
    return this.wordCursor >= this.expected.words.length;
  }

  get judgedWordCount() {
    return this.wordCursor;
  }

  /** Sounds of the take already used by judged words (or dropped as noise): the decoder may forget them. */
  get consumedTokenCount() {
    return this.consumedTokens;
  }

  update({ tokens, offset = 0, settledCount, isFinal }: HeardUpdate): WordResult[] {
    if (this.isComplete) return [];

    this.dropExcessPendingTokens(offset + tokens.length);

    const pending = tokens.slice(Math.max(0, this.consumedTokens - offset));
    const settled = isFinal ? pending.length : Math.max(0, settledCount - this.consumedTokens);

    const windowEnd = Math.min(this.expected.units.length, this.unitCursor + this.settings.windowUnits);
    const window = this.expected.units.slice(this.unitCursor, windowEnd);

    const alignment = alignToExpected(
      pending.map((token) => token.id),
      window,
      this.scratch,
    );

    const results: WordResult[] = [];
    const windowStart = this.unitCursor;
    let lastJudgedEnd = 0;

    while (!this.isComplete) {
      const word = this.expected.words[this.wordCursor];
      const start = word.unitStart - windowStart;
      const end = word.unitEnd - windowStart;

      if (end > window.length) break;
      if (!this.isWordReady(end, alignment, settled, isFinal)) break;

      results.push(this.judgeWord(word, start, end, alignment, pending));

      lastJudgedEnd = end;
      this.wordCursor += 1;
    }

    if (results.length > 0) {
      this.consumedTokens += alignment.heardBoundary[lastJudgedEnd];
      this.unitCursor = windowStart + lastJudgedEnd;
    }

    return results;
  }

  /** Sounds that never match anything (talking, noise) must not grow forever. */
  private dropExcessPendingTokens(totalTokens: number) {
    const pendingCount = totalTokens - this.consumedTokens;
    const excess = pendingCount - this.settings.maxPendingTokens;

    if (excess > 0) this.consumedTokens += excess;
  }

  /**
   * A word is judged once the alignment has moved past it (the next word has
   * begun) and the sounds it used are settled. The surah's last word, or any
   * word when the take ends, only needs to be fully covered.
   */
  private isWordReady(end: number, alignment: SequenceAlignment, settled: number, isFinal: boolean) {
    const isLastWord = this.wordCursor === this.expected.words.length - 1;
    const isCovered = isFinal || isLastWord ? end <= alignment.endUnit : end < alignment.endUnit;

    return isCovered && alignment.heardBoundary[end] <= settled;
  }

  private judgeWord(
    word: ExpectedWord,
    start: number,
    end: number,
    alignment: SequenceAlignment,
    pending: HeardToken[],
  ): WordResult {
    const unitCount = end - start;

    let errors = 0;
    let deleted = 0;
    let firstMs: number | null = null;
    let lastMs: number | null = null;

    for (let unit = start; unit < end; unit += 1) {
      const placed = alignment.units[unit];

      if (placed.kind === "delete") {
        deleted += 1;
        errors += 1;
        continue;
      }

      const token = pending[placed.heardIndex];
      firstMs ??= token.firstMs;
      lastMs = token.lastMs;

      const isUnclear = token.confidence !== null && token.confidence < this.settings.lowConfidence;
      if (placed.kind === "substitute" || isUnclear) errors += 1;
    }

    // Extra sounds inside the word (not at its edges) are mistakes too.
    for (let unit = start + 1; unit < end; unit += 1) {
      errors += alignment.insertionsBefore[unit];
    }

    return {
      ayahIndex: word.ayahIndex,
      wordIndex: word.wordIndex,
      status: this.statusFor(unitCount, deleted, errors),
      durationSeconds: this.durationFor(firstMs, lastMs),
      // On the take's clock; the engine moves them onto performance.now().
      ...(firstMs !== null && lastMs !== null && { heardFromMs: firstMs, heardToMs: lastMs }),
    };
  }

  private statusFor(unitCount: number, deleted: number, errors: number): WordStatus {
    if (unitCount === 0) return "correct";
    if (deleted === unitCount) return "skipped";

    return errors / unitCount > this.settings.wrongWordErrorRatio ? "wrong" : "correct";
  }

  /** Time since the previous word ended, so the pauses between words count as reading time. */
  private durationFor(firstMs: number | null, lastMs: number | null) {
    if (lastMs === null) return 0;

    const startMs = this.previousWordEndMs ?? firstMs ?? lastMs;
    this.previousWordEndMs = lastMs;

    return Math.max(0, lastMs - startMs) / 1000;
  }
}
