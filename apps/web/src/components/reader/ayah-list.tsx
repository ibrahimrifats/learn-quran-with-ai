import { useCallback } from "react";

import { TranslationSource } from "@/components/quran/translation-source";
import { layoutClasses } from "@/config/layout-classes";
import type { ArabicScript } from "@/lib/reader/arabic-script";
import { unlockSharedAudioContext } from "@/lib/reader/shared-audio-context";
import { cn } from "@/lib/utils";
import type { SurahDetail } from "@/types/quran";

import { AyahItem } from "./ayah-item";
import type { WordData } from "./hooks/use-word-data";
import type { ReaderSession } from "./hooks/use-reader-session";
import { SurahTitleBanner } from "./surah-title-banner";

interface AyahListProps {
  surah: SurahDetail;
  /** Rows drawn so far (use-progressive-ayat.ts); the rest of the surah follows. */
  renderedCount: number;
  ayatWords: string[][];
  /** The script drawn; IndoPak words replace the Uthmani ones index for index (see use-arabic-script.ts). */
  script: ArabicScript;
  scriptWords: string[][] | null;
  /** Transliteration and word meanings, when the reader turned them on. */
  wordData: WordData;
  session: ReaderSession;
  onOpenTafseer: (ayahIndex: number) => void;
  className?: string;
}

export function AyahList({ surah, renderedCount, ayatWords, script, scriptWords, wordData, session, onOpenTafseer, className }: AyahListProps) {
  const isFlow = session.view === "flow";
  const { retryAyah } = session;
  const canReadAgain = session.mode !== "read" && !session.isListening;

  const readAgain = useCallback(
    (ayahIndex: number) => {
      // Inside the tap, before any await: phones only start audio from a gesture.
      unlockSharedAudioContext();
      void retryAyah(ayahIndex);
    },
    [retryAyah],
  );

  return (
    <section aria-label={surah.nameTransliterated} data-script={script} className={cn(layoutClasses.reader.page, className)}>
      <SurahTitleBanner titleArabic={surah.titleArabic} />

      <div
        dir={isFlow ? "rtl" : undefined}
        className={cn(
          isFlow && "py-4 text-justify",
          isFlow && "reader-arabic font-quran",
          isFlow && layoutClasses.reader.flowArabic,
        )}
      >
        {surah.ayat.slice(0, renderedCount).map((ayah, ayahIndex) => (
          <AyahItem
            key={ayah.number}
            ayah={ayah}
            ayahIndex={ayahIndex}
            words={scriptWords?.[ayahIndex] ?? ayatWords[ayahIndex]}
            transliteration={wordData.transliteration?.[ayahIndex]}
            glosses={wordData.glosses?.[ayahIndex]}
            surahNumber={surah.number}
            surahSlug={surah.slug}
            surahName={surah.nameTransliterated}
            translationId={surah.translationId}
            translationSource={surah.translationSource}
            mode={session.mode}
            view={session.view}
            statusLine={session.statusLines.get(ayahIndex)}
            currentWordIndex={session.currentWord?.ayahIndex === ayahIndex ? session.currentWord.wordIndex : null}
            isRevealed={session.isPeekingAll || session.peekedAyat.has(ayahIndex)}
            isPeeked={session.peekedAyat.has(ayahIndex)}
            onTogglePeek={session.togglePeek}
            canReadAgain={canReadAgain}
            onReadAgain={readAgain}
            onOpenTafseer={onOpenTafseer}
          />
        ))}
      </div>

      {!isFlow && (
        // One line for the whole surah, after its last ayah so nothing stands
        // between the title and the Quran. Hidden with the translation itself.
        <p className="reader-translation mt-4 text-center">
          <TranslationSource translationId={surah.translationId} credit={surah.translationSource} />
        </p>
      )}
    </section>
  );
}
