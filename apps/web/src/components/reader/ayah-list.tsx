import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";
import type { SurahDetail } from "@/types/quran";

import { AyahItem } from "./ayah-item";
import type { ReaderSession } from "./hooks/use-reader-session";
import { SurahTitleBanner } from "./surah-title-banner";

interface AyahListProps {
  surah: SurahDetail;
  /** Rows drawn so far (use-progressive-ayat.ts); the rest of the surah follows. */
  renderedCount: number;
  ayatWords: string[][];
  session: ReaderSession;
  onOpenTafseer: (ayahIndex: number) => void;
  className?: string;
}

export function AyahList({ surah, renderedCount, ayatWords, session, onOpenTafseer, className }: AyahListProps) {
  const isFlow = session.view === "flow";

  return (
    <section aria-label={surah.nameTransliterated} className={cn(layoutClasses.reader.page, className)}>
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
            words={ayatWords[ayahIndex]}
            surahNumber={surah.number}
            surahSlug={surah.slug}
            surahName={surah.nameTransliterated}
            mode={session.mode}
            view={session.view}
            statusLine={session.statusLines.get(ayahIndex)}
            currentWordIndex={session.currentWord?.ayahIndex === ayahIndex ? session.currentWord.wordIndex : null}
            isRevealed={session.isPeekingAll || session.peekedAyat.has(ayahIndex)}
            isPeeked={session.peekedAyat.has(ayahIndex)}
            onTogglePeek={session.togglePeek}
            onOpenTafseer={onOpenTafseer}
          />
        ))}
      </div>

    </section>
  );
}
