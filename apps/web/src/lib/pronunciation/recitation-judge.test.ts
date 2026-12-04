import { describe, expect, it } from "vitest";

import { assembleExpectedRecitation, mapModelWordToDisplayWord } from "./expected-recitation";
import { RecitationJudge, type HeardToken, type JudgeSettings } from "./recitation-judge";
import { alignToExpected, createAlignmentScratch } from "./sequence-alignment";

const WORD_BAR = 99;

const SETTINGS: JudgeSettings = {
  windowUnits: 600,
  maxPendingTokens: 400,
  wrongWordErrorRatio: 0.25,
  lowConfidence: 0.35,
};

/** Two ayat: [10 11 12 | 20 21 22 23] and [30 31 | 40 41 42]. */
const TABLES = [
  { units: [10, 11, 12, WORD_BAR, 20, 21, 22, 23], words: [0, 0, 0, 0, 1, 1, 1, 1], wordCount: 2 },
  { units: [30, 31, WORD_BAR, 40, 41, 42], words: [0, 0, 0, 1, 1, 1], wordCount: 2 },
];

const AYAT_WORDS = [
  ["first", "second"],
  ["third", "fourth"],
];

function expectedFromStart() {
  return assembleExpectedRecitation(
    TABLES,
    { ayatWords: AYAT_WORDS, startAt: { ayahIndex: 0, wordIndex: 0 } },
    new Set([WORD_BAR]),
  );
}

function heard(ids: number[], confidence: number | null = 0.9): HeardToken[] {
  return ids.map((id, index) => ({ id, firstMs: index * 100, lastMs: index * 100 + 80, confidence }));
}

function judgeAll(ids: number[], isFinal = true) {
  const judge = new RecitationJudge(expectedFromStart(), SETTINGS);
  const tokens = heard(ids);

  return judge.update({ tokens, settledCount: tokens.length, isFinal });
}

describe("alignToExpected", () => {
  it("covers only the prefix the learner has read", () => {
    const alignment = alignToExpected([1, 2], [1, 2, 3, 4]);

    expect(alignment.endUnit).toBe(2);
    expect(alignment.units.map((unit) => unit.kind)).toEqual(["match", "match"]);
  });

  it("marks a misread sound as a substitution", () => {
    const alignment = alignToExpected([1, 9, 3], [1, 2, 3]);

    expect(alignment.units.map((unit) => unit.kind)).toEqual(["match", "substitute", "match"]);
  });

  it("marks a missing sound as a deletion once later sounds confirm it", () => {
    const alignment = alignToExpected([1, 3, 4], [1, 2, 3, 4]);

    expect(alignment.units.map((unit) => unit.kind)).toEqual(["match", "delete", "match", "match"]);
  });

  it("waits on a tie instead of guessing", () => {
    const alignment = alignToExpected([1, 3], [1, 2, 3]);

    expect(alignment.endUnit).toBe(1);
  });

  it("gives the same answer with reused tables, after a larger and a smaller alignment", () => {
    const scratch = createAlignmentScratch();
    const big = alignToExpected([5, 6, 7, 8, 9, 1, 2, 3], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], scratch);
    const small = alignToExpected([1, 3, 4], [1, 2, 3, 4], scratch);

    expect(big).toEqual(alignToExpected([5, 6, 7, 8, 9, 1, 2, 3], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
    expect(small).toEqual(alignToExpected([1, 3, 4], [1, 2, 3, 4]));
  });
});

describe("assembleExpectedRecitation", () => {
  it("drops word bars and gives each displayed word its own units", () => {
    const expected = expectedFromStart();

    expect(expected.units).toEqual([10, 11, 12, 20, 21, 22, 23, 30, 31, 40, 41, 42]);
    expect(expected.words.map((word) => [word.unitStart, word.unitEnd])).toEqual([
      [0, 3],
      [3, 7],
      [7, 9],
      [9, 12],
    ]);
  });

  it("starts from the requested word", () => {
    const expected = assembleExpectedRecitation(
      TABLES,
      { ayatWords: AYAT_WORDS, startAt: { ayahIndex: 0, wordIndex: 1 } },
      new Set([WORD_BAR]),
    );

    expect(expected.words[0]).toMatchObject({ ayahIndex: 0, wordIndex: 1 });
    expect(expected.units[0]).toBe(20);
  });

  it("spreads model words over a different number of displayed words", () => {
    expect(mapModelWordToDisplayWord(1, 2, 2)).toBe(1);
    expect(mapModelWordToDisplayWord(3, 4, 2)).toBe(1);
    expect(mapModelWordToDisplayWord(0, 4, 2)).toBe(0);
  });
});

describe("RecitationJudge", () => {
  it("passes a clean recitation", () => {
    const results = judgeAll([10, 11, 12, 20, 21, 22, 23, 30, 31, 40, 41, 42]);

    expect(results.map((result) => result.status)).toEqual(["correct", "correct", "correct", "correct"]);
  });

  it("flags a word with a misread sound", () => {
    const results = judgeAll([10, 11, 12, 20, 77, 78, 23, 30, 31, 40, 41, 42]);

    expect(results.map((result) => result.status)).toEqual(["correct", "wrong", "correct", "correct"]);
  });

  it("marks a word the learner did not say as skipped", () => {
    const results = judgeAll([10, 11, 12, 20, 21, 22, 23, 40, 41, 42]);

    expect(results.map((result) => result.status)).toEqual(["correct", "correct", "skipped", "correct"]);
  });

  it("treats low-confidence sounds as unclear", () => {
    const judge = new RecitationJudge(expectedFromStart(), SETTINGS);
    const tokens = [...heard([10, 11, 12], 0.1), ...heard([20, 21, 22, 23])];

    const results = judge.update({ tokens, settledCount: tokens.length, isFinal: true });

    expect(results[0].status).toBe("wrong");
  });

  it("waits for the next word to begin before judging, then reports in order", () => {
    const judge = new RecitationJudge(expectedFromStart(), SETTINGS);

    const firstWordOnly = heard([10, 11, 12]);
    expect(judge.update({ tokens: firstWordOnly, settledCount: 3, isFinal: false })).toEqual([]);

    const intoSecondWord = heard([10, 11, 12, 20]);
    const results = judge.update({ tokens: intoSecondWord, settledCount: 4, isFinal: false });

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ ayahIndex: 0, wordIndex: 0, status: "correct" });
    expect(judge.judgedWordCount).toBe(1);
  });

  it("does not judge sounds the model may still change", () => {
    const judge = new RecitationJudge(expectedFromStart(), SETTINGS);
    const tokens = heard([10, 11, 12, 20, 21]);

    expect(judge.update({ tokens, settledCount: 2, isFinal: false })).toEqual([]);
  });

  it("never reports a word twice across updates", () => {
    const judge = new RecitationJudge(expectedFromStart(), SETTINGS);
    const ids = [10, 11, 12, 20, 21, 22, 23, 30, 31, 40, 41, 42];
    const reported: string[] = [];

    for (let length = 1; length <= ids.length; length += 1) {
      const tokens = heard(ids.slice(0, length));
      const isFinal = length === ids.length;

      for (const result of judge.update({ tokens, settledCount: length, isFinal })) {
        reported.push(`${result.ayahIndex}:${result.wordIndex}`);
      }
    }

    expect(reported).toEqual(["0:0", "0:1", "1:0", "1:1"]);
    expect(judge.isComplete).toBe(true);
  });

  it("judges the same when used-up sounds are forgotten (offset)", () => {
    const ids = [10, 11, 12, 20, 77, 78, 23, 30, 31, 40, 41, 42];
    const keepEverything = new RecitationJudge(expectedFromStart(), SETTINGS);
    const forgetUsedUp = new RecitationJudge(expectedFromStart(), SETTINGS);
    const all = heard(ids);
    const statuses: [string[], string[]] = [[], []];

    for (let length = 1; length <= ids.length; length += 1) {
      const isFinal = length === ids.length;
      const offset = forgetUsedUp.consumedTokenCount;

      keepEverything
        .update({ tokens: all.slice(0, length), settledCount: length, isFinal })
        .forEach((result) => statuses[0].push(result.status));
      forgetUsedUp
        .update({ tokens: all.slice(offset, length), offset, settledCount: length, isFinal })
        .forEach((result) => statuses[1].push(result.status));
    }

    expect(statuses[1]).toEqual(statuses[0]);
    expect(statuses[0]).toEqual(["correct", "wrong", "correct", "correct"]);
  });

  it("ignores noise that matches nothing", () => {
    const judge = new RecitationJudge(expectedFromStart(), { ...SETTINGS, maxPendingTokens: 5 });
    const tokens = heard([1, 2, 3, 4, 5, 6, 7, 8]);

    expect(judge.update({ tokens, settledCount: tokens.length, isFinal: false })).toEqual([]);
    expect(judge.judgedWordCount).toBe(0);
  });
});
