/**
 * Lines up quran.com's words with the tokens of our Uthmani text
 * (public/quran/arabic/{surah}.json split on spaces), so word data sits at
 * the same index the reader and the recitation engine use.
 *
 * Pure function: no I/O, so it is unit-tested (align-words.test.ts).
 */

/** Signs printed on their own between words: rub al-hizb (۞) and sajdah (۩). */
const STANDALONE_SIGNS = /^[۞۩]$/;

export interface SourceWord {
  /** quran.com's Uthmani text for the word, used only to compare letters. */
  uthmani: string;
  /** The value to place: a gloss or a transliteration. */
  value: string;
}

/** Letters only (no marks, tatweel or spelling variants of alif and ya): to compare word boundaries, never to show. */
export const skeleton = (text: string) =>
  text
    .normalize("NFC")
    .replace(/ى/g, "ي")
    .replace(/ٱ/g, "ا")
    .replace(/[^ء-غف-ي]/g, "");

/**
 * One value per token, or null when the words can't be lined up.
 *
 * 1. Same number of words: index by index (almost every ayah).
 * 2. Otherwise letters decide the groups. Several quran.com words in one
 *    token ("مَالِيَ" = "مَا لِىَ") are joined with a space. One quran.com
 *    word spanning several tokens goes on the first token and the others get
 *    null: the meaning is never cut in two by guessing.
 *
 * Hizb and sajdah signs always get null: they are not words.
 */
export function alignWords(tokens: string[], source: SourceWord[]): (string | null)[] | null {
  const wordTokens = tokens.filter((token) => !STANDALONE_SIGNS.test(token));
  let aligned: (string | null)[] | null;

  if (wordTokens.length === source.length) {
    aligned = source.map((word) => word.value);
  } else {
    aligned = alignByLetters(wordTokens, source);
    if (!aligned) return null;
  }

  tokens.forEach((token, at) => {
    if (STANDALONE_SIGNS.test(token)) aligned.splice(at, 0, null);
  });
  return aligned;
}

/** Two pointers over both letter streams: O(tokens + words) time and space. */
function alignByLetters(tokens: string[], source: SourceWord[]): (string | null)[] | null {
  const aligned: (string | null)[] = [];
  let t = 0;
  let s = 0;

  while (t < tokens.length && s < source.length) {
    const groupTokens = [tokens[t++]];
    const groupWords = [source[s++]];
    let tokenLetters = skeleton(groupTokens[0]);
    let wordLetters = skeleton(groupWords[0].uthmani);

    while (tokenLetters !== wordLetters) {
      if (tokenLetters.length < wordLetters.length && t < tokens.length) {
        groupTokens.push(tokens[t]);
        tokenLetters += skeleton(tokens[t++]);
      } else if (wordLetters.length < tokenLetters.length && s < source.length) {
        groupWords.push(source[s]);
        wordLetters += skeleton(source[s++].uthmani);
      } else {
        return null;
      }
    }

    const value = groupWords.map((word) => word.value).join(" ");
    aligned.push(value, ...Array<null>(groupTokens.length - 1).fill(null));
  }

  return t === tokens.length && s === source.length ? aligned : null;
}
