import type { WordRef } from "./word";

/**
 * PLANNED (not used yet): Arabic dictionary, word grammar, verb forms and
 * example sentences. Types only; see docs/architecture.md.
 *
 * Open by design: new parts of speech, roles, forms or languages are new
 * DATA, not new types. Data stores stable codes ("interrogative", "hal");
 * the label a reader sees comes from src/i18n/messages, so "interrogative"
 * can read "প্রশ্নবাচক" in Bengali without touching the data.
 */

/** Word class (the badge next to a word: noun, verb, interrogative…). */
export type PartOfSpeech =
  | "noun"
  | "verb"
  | "adjective"
  | "adverb"
  | "pronoun"
  | "proper_noun"
  | "preposition"
  | "conjunction"
  | "interrogative"
  | "particle";

/**
 * Grammatical role in a sentence (i'rab), e.g. "hal" (حال, circumstantial),
 * "maf'ul_bihi" (object). A string, not a union: the list is long and grows
 * with the data, and the UI only needs a translation key for each code.
 */
export type GrammaticalRole = string;

/** Root letters plus a stable id, e.g. { id: "ktb", letters: "ك ت ب" }. */
export interface ArabicRoot {
  id: string;
  letters: string;
}

/** One meaning of an entry, in one language. An entry has many. */
export interface DictionarySense {
  languageCode: string;
  gloss: string;
  note?: string;
}

export interface ExampleSentence {
  arabic: string;
  translation: string;
  languageCode: string;
  audioUrl?: string;
  /** Set when the example is an ayah, so the UI can link to it. */
  source?: WordRef;
}

/** Other forms of a noun or adjective, e.g. the broken plural كُتُب of كِتَاب. */
export interface Inflection {
  kind: "plural" | "dual" | "feminine" | "diminutive";
  arabic: string;
}

export interface DictionaryEntry {
  id: string;
  /** Fully vowelled form, e.g. "مَتَى". */
  lemma: string;
  /** Same word without harakat, e.g. "متى"; used for vowel-insensitive search. */
  lemmaPlain: string;
  partOfSpeech: PartOfSpeech;
  grammaticalRoles?: GrammaticalRole[];
  root?: ArabicRoot;
  inflections?: Inflection[];
  senses: DictionarySense[];
  examples: ExampleSentence[];
  audioUrl?: string;
}

/** "ignore": "ذهب" also finds "ذَهَبَ". "exact": harakat must match. */
export type VowelMatching = "ignore" | "exact";

export interface DictionaryQuery {
  /** Arabic (with or without harakat) or a word in `languageCode`. */
  text: string;
  languageCode: string;
  vowels: VowelMatching;
  /** "quran": only words that occur in the Quran (a "Quran dictionary" tab). */
  scope?: "all" | "quran";
  limit?: number;
}

export interface DictionarySearchResult {
  entry: DictionaryEntry;
  matchedOn: "arabic" | "translation";
  /** Higher is better; only comparable within one search. */
  score: number;
}

/**
 * One conjugated form. Every field except `name` and `arabic` is optional,
 * so the same type holds "past, 3rd person masculine singular" and
 * "verbal noun" alike, and any number of forms (24 or more) per verb.
 */
export interface VerbForm {
  name: "past" | "present" | "imperative" | "verbal_noun" | "active_participle" | "passive_participle";
  arabic: string;
  person?: 1 | 2 | 3;
  number?: "singular" | "dual" | "plural";
  gender?: "masculine" | "feminine";
  voice?: "active" | "passive";
  transliteration?: string;
}

export interface VerbConjugation {
  lemmaId: string;
  /** Verb measure (wazn), "I" to "X". */
  measure: string;
  forms: VerbForm[];
}
