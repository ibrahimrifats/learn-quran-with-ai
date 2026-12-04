export type UnitAlignment =
  | { kind: "match" | "substitute"; heardIndex: number }
  | { kind: "delete" };

export interface SequenceAlignment {
  /** How many expected units the heard sounds cover (a prefix of `expected`). */
  endUnit: number;

  /** One entry per covered expected unit, in order. */
  units: UnitAlignment[];

  /** Extra heard sounds before expected unit k (k = 0..endUnit). */
  insertionsBefore: number[];

  /** Heard sounds used up after expected unit k - 1 (k = 0..endUnit). */
  heardBoundary: number[];
}

const DIAGONAL = 0;
const INSERT = 1;
const DELETE = 2;

/** The DP tables, kept by a caller that aligns again and again (the judge, every chunk). */
export interface AlignmentScratch {
  cost: Int32Array;
  step: Uint8Array;
}

export function createAlignmentScratch(): AlignmentScratch {
  return { cost: new Int32Array(0), step: new Uint8Array(0) };
}

/** Grows the tables only when a larger alignment needs it (doubling, so growth is amortised O(1)). */
function tablesFor(cells: number, scratch?: AlignmentScratch): AlignmentScratch {
  if (!scratch) return { cost: new Int32Array(cells), step: new Uint8Array(cells) };

  if (scratch.cost.length < cells) {
    const size = Math.max(cells, scratch.cost.length * 2);
    scratch.cost = new Int32Array(size);
    scratch.step = new Uint8Array(size);
  }

  return scratch;
}

/**
 * Semi-global edit-distance alignment (Needleman-Wunsch with unit costs).
 * Every heard sound must be placed, but only a prefix of the expected
 * sequence has to be covered: the learner is still reading the rest.
 *
 * Time and memory are O(heard × expected); callers keep both short with a
 * sliding window. Pass `scratch` to reuse the tables between calls; every
 * cell that is read is written first, so the result is the same.
 */
export function alignToExpected(heard: number[], expected: number[], scratch?: AlignmentScratch): SequenceAlignment {
  const rows = heard.length + 1;
  const columns = expected.length + 1;

  const { cost, step } = tablesFor(rows * columns, scratch);
  cost[0] = 0;

  for (let j = 1; j < columns; j += 1) {
    cost[j] = j;
    step[j] = DELETE;
  }

  for (let i = 1; i < rows; i += 1) {
    cost[i * columns] = i;
    step[i * columns] = INSERT;

    for (let j = 1; j < columns; j += 1) {
      const here = i * columns + j;
      const mismatch = heard[i - 1] === expected[j - 1] ? 0 : 1;

      const diagonal = cost[here - columns - 1] + mismatch;
      const insert = cost[here - columns] + 1;
      const remove = cost[here - 1] + 1;

      if (diagonal <= insert && diagonal <= remove) {
        cost[here] = diagonal;
        step[here] = DIAGONAL;
      } else if (insert <= remove) {
        cost[here] = insert;
        step[here] = INSERT;
      } else {
        cost[here] = remove;
        step[here] = DELETE;
      }
    }
  }

  // Ties go to the shorter prefix: an unclear sound waits for more audio
  // instead of being pinned to the next word too early.
  const lastRow = (rows - 1) * columns;
  let endUnit = 0;

  for (let j = 1; j < columns; j += 1) {
    if (cost[lastRow + j] < cost[lastRow + endUnit]) endUnit = j;
  }

  const steps: number[] = [];
  let i = rows - 1;
  let j = endUnit;

  while (i > 0 || j > 0) {
    const move = step[i * columns + j];
    steps.push(move);

    if (move !== INSERT) j -= 1;
    if (move !== DELETE) i -= 1;
  }

  steps.reverse();

  return replaySteps(steps, heard, expected, endUnit);
}

function replaySteps(
  steps: number[],
  heard: number[],
  expected: number[],
  endUnit: number,
): SequenceAlignment {
  const units: UnitAlignment[] = [];
  const insertionsBefore = [0];
  const heardBoundary = [0];

  let heardIndex = 0;

  for (const move of steps) {
    if (move === INSERT) {
      insertionsBefore[units.length] += 1;
      heardIndex += 1;
      continue;
    }

    if (move === DIAGONAL) {
      const unit = expected[units.length];
      const kind = heard[heardIndex] === unit ? "match" : "substitute";

      units.push({ kind, heardIndex });
      heardIndex += 1;
    } else {
      units.push({ kind: "delete" });
    }

    insertionsBefore.push(0);
    heardBoundary.push(heardIndex);
  }

  return { endUnit, units, insertionsBefore, heardBoundary };
}
