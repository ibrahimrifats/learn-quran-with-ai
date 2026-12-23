/** One ayah for the search preview card. */
export interface AyahPreview {
  arabic: string;
  /** Null when the translation file couldn't be loaded; the Arabic still shows. */
  translation: string | null;
  /** Names the translation; null without one. */
  credit: string | null;
}

/**
 * Loads a single ayah for search ("2:255"). Browser only. Rejects when even
 * the Arabic text can't be loaded (offline before the first visit).
 */
export interface AyahPreviewReader {
  load(surah: number, ayah: number, translationId: string): Promise<AyahPreview>;
}
