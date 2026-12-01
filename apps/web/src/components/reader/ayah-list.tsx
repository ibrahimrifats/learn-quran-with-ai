import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { SurahDetail } from "@/types/quran";

import { AyahItem } from "./ayah-item";
import type { ReaderSession } from "./hooks/use-reader-session";
import { useReaderTypography } from "./settings/use-reader-typography";
import { SurahTitleBanner } from "./surah-title-banner";

interface AyahListProps {
  surah: SurahDetail;
  ayatWords: string[][];
  session: ReaderSession;
  onOpenTafseer: (ayahIndex: number) => void;
  /** Focus mode: no card background or border, just the words (tablet+). */
  isPlain?: boolean;
  className?: string;
}

export function AyahList({ surah, ayatWords, session, onOpenTafseer, isPlain = false, className }: AyahListProps) {
  const text = useUiText();
  const isFlow = session.view === "flow";
  const typography = useReaderTypography();

  return (
    <section
      aria-label={surah.nameTransliterated}
      className={cn(
        "rounded-[20px] border border-line bg-surface tablet:rounded-3xl",
        isPlain && "tablet:border-transparent tablet:bg-transparent",
        layoutClasses.reader.page,
        className,
      )}
    >
      <SurahTitleBanner titleArabic={surah.titleArabic} />

      <div
        dir={isFlow ? "rtl" : undefined}
        className={cn(
          isFlow && "py-4 text-justify leading-[2.3]",
          isFlow && typography.arabicFamily,
          isFlow && typography.flowArabicSize,
        )}
      >
        {surah.ayat.map((ayah, ayahIndex) => (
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
            statusByWord={session.statusByWord}
            currentWordIndex={session.currentWord?.ayahIndex === ayahIndex ? session.currentWord.wordIndex : null}
            isRevealed={session.isPeekingAll || session.peekedAyat.has(ayahIndex)}
            isPeeked={session.peekedAyat.has(ayahIndex)}
            onTogglePeek={session.togglePeek}
            onOpenTafseer={onOpenTafseer}
          />
        ))}
      </div>

      <p className="mt-4 text-center text-sm text-muted">{text.reader.translationCredit(surah.translationSource)}</p>
    </section>
  );
}
