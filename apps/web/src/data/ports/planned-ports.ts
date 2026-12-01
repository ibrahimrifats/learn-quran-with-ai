import type {
  DictionaryEntry,
  DictionaryQuery,
  DictionarySearchResult,
  VerbConjugation,
} from "@/types/dictionary";
import type { QuranWord, WordRef } from "@/types/word";

/**
 * PLANNED ports, not implemented or wired yet. They fix the contract now so
 * the features can be built later without changing existing code:
 *
 *   1. write an adapter class that implements the port (src/data/adapters)
 *   2. add one line to src/data/services.ts
 *   3. build the UI against `services.<name>`
 *
 * See docs/architecture.md for the matching database tables.
 */

/** Word-by-word meanings and word info (class, role, root) for the reader. */
export interface WordByWordReader {
  /** One inner array per ayah, in order. Empty when the language has no word data. */
  getSurahWords(surahNumber: number, languageCode: string): Promise<QuranWord[][]>;
}

/** Arabic ⇄ any-language dictionary. */
export interface Dictionary {
  search(query: DictionaryQuery): Promise<DictionarySearchResult[]>;
  /** Null when no entry has this id. Senses are filtered to `languageCode` (English fallback). */
  getEntry(id: string, languageCode: string): Promise<DictionaryEntry | null>;
  /** Other entries from the same root ("Same root" section). Excludes `exceptEntryId`. */
  findByRoot(rootId: string, languageCode: string, exceptEntryId?: string): Promise<DictionaryEntry[]>;
}

/** All forms of a verb (past, present, imperative, verbal noun…). */
export interface VerbConjugator {
  /** Null when the lemma is not a verb or has no conjugation data. */
  conjugate(lemmaId: string): Promise<VerbConjugation | null>;
}

/** What the AI assistant is asked about: a dictionary entry or a Quran word. */
export type AssistantSubject = { kind: "entry"; entryId: string } | { kind: "quran_word"; ref: WordRef };

export interface AssistantRequest {
  subject: AssistantSubject;
  /** Free text, or a quick-prompt id such as "explain_briefly". */
  question: string;
  languageCode: string;
  userId: string;
}

/**
 * AI help about one word. Streams the answer in chunks so the UI can show
 * text as it arrives. The model behind it (Claude, a FastAPI service, a local
 * model) is an adapter detail, so it can change without touching the UI.
 */
export interface WordAssistant {
  /** Quick-prompt ids for the UI; their labels live in src/i18n/messages. */
  quickPrompts(): readonly string[];
  ask(request: AssistantRequest): AsyncIterable<string>;
}

/** Per-user limits for paid or costly features ("5/5 AI questions left today"). */
export interface UsageLimiter {
  remaining(userId: string, feature: string): Promise<{ used: number; limit: number }>;
  /** Returns false (and records nothing) when the user is out of quota. */
  tryConsume(userId: string, feature: string): Promise<boolean>;
}

/** Saved words and ayat for a signed-in user. */
export type BookmarkTarget = { kind: "entry"; entryId: string } | { kind: "ayah"; surah: number; ayah: number };

export interface BookmarkStore {
  list(userId: string): Promise<BookmarkTarget[]>;
  /** Idempotent: adding an existing bookmark is not an error. */
  add(userId: string, target: BookmarkTarget): Promise<void>;
  remove(userId: string, target: BookmarkTarget): Promise<void>;
}
