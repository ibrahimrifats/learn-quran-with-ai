import { describe, expect, it } from "vitest";

import { alignWords } from "./align-words.ts";

const word = (uthmani: string, value: string) => ({ uthmani, value });

describe("alignWords", () => {
  it("pairs words index by index when the counts match", () => {
    expect(alignWords(["بِسۡمِ", "ٱللَّهِ"], [word("بِسْمِ", "In (the) name"), word("ٱللَّهِ", "(of) Allah")])).toEqual([
      "In (the) name",
      "(of) Allah",
    ]);
  });

  it("joins two source words that are one token in our text", () => {
    expect(alignWords(["مَالِيَ"], [word("مَا", "what"), word("لِىَ", "(is) for me")])).toEqual(["what (is) for me"]);
  });

  it("puts a source word spanning two tokens on the first, never splitting the meaning", () => {
    expect(alignWords(["بَعۡدَ", "مَا", "جَآءَ"], [word("بَعْدَ مَا", "after what"), word("جَآءَ", "came")])).toEqual([
      "after what",
      null,
      "came",
    ]);
  });

  it("gives hizb and sajdah signs no value, at their own index", () => {
    expect(alignWords(["۞", "وَٱعۡلَمُوٓاْ"], [word("وَٱعْلَمُوٓا۟", "And know")])).toEqual([null, "And know"]);
  });

  it("refuses words whose letters don't line up, rather than shifting meanings", () => {
    expect(alignWords(["كِتَٰبٌ", "مُّبِينٌ", "هُدًى"], [word("قَلَمٌ", "a pen"), word("نُورٌ", "light")])).toBeNull();
  });
});
