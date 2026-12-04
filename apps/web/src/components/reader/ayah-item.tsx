import { BookOpen, Eye } from "lucide-react";
import type { MouseEvent } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { AyahNumberMark } from "@/components/quran/ayah-number-mark";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import type { ReaderMode, ReaderView } from "@/lib/reader/reader-types";
import { wordKey } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";
import type { WordStatus } from "@/types/pronunciation";
import type { Ayah } from "@/types/quran";

import { AyahActionsMenu } from "./ayah-actions/ayah-actions-menu";
import { useRecitingWordIndex } from "./audio/ayah-audio-context";
import { AyahPlayButton } from "./audio/ayah-play-button";
import { AyahWord } from "./ayah-word";

interface AyahItemProps {
  ayah: Ayah;
  ayahIndex: number;
  words: string[];
  surahNumber: number;
  surahSlug: string;
  surahName: string;
  mode: ReaderMode;
  view: ReaderView;
  statusByWord: Map<string, WordStatus>;
  currentWordIndex: number | null;
  isRevealed: boolean;
  isPeeked: boolean;
  onTogglePeek: (ayahIndex: number) => void;
  onOpenTafseer: (ayahIndex: number) => void;
}

export function AyahItem({
  ayah,
  ayahIndex,
  words,
  surahNumber,
  surahSlug,
  surahName,
  mode,
  view,
  statusByWord,
  currentWordIndex,
  isRevealed,
  isPeeked,
  onTogglePeek,
  onOpenTafseer,
}: AyahItemProps) {
  const text = useUiText();
  const reference = `${surahNumber}:${ayah.number}`;
  const recitingWordIndex = useRecitingWordIndex(reference);
  const isFlow = view === "flow";
  // "Hide Arabic" (a CSS setting) applies to reading only: AI practice and
  // memorizing need the Arabic on screen to follow the reciter's words.
  const isArabicHideable = !isFlow && mode === "read";

  // The text itself is clickable for mouse/touch users; the Tafseer link
  // below is the keyboard, screen reader and crawler path to the same content.
  const openTafseer = () => onOpenTafseer(ayahIndex);

  const handleTafseerLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const opensNewTab = event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;
    if (opensNewTab) return;

    event.preventDefault();
    openTafseer();
  };

  return (
    <div
      data-ayah-index={ayahIndex}
      className={cn(isFlow ? "inline" : "block border-b border-line py-5 last:border-b-0 tablet:py-6")}
    >
      {!isFlow && (
        <div className="mb-1 flex items-center gap-1">
          <span className="inline-flex h-7 items-center rounded-full bg-surface-2 px-2.5 text-sm font-medium text-muted tabular-nums">
            {reference}
          </span>

          <span className="flex-1" />

          {mode === "memorize" && (
            <button
              type="button"
              aria-label={text.reader.peekLabel(reference)}
              onClick={() => onTogglePeek(ayahIndex)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium no-underline transition-colors duration-200 hover:glass-hover text-accent"
            >
              <Eye aria-hidden="true" className="size-4" strokeWidth={2} />
              {isPeeked ? text.reader.hide : text.reader.peek}
            </button>
          )}

          <AyahPlayButton surah={surahNumber} ayah={ayah.number} reference={reference} />

          <LocaleLink
            href={routes.ayah(surahSlug, ayah.number)}
            prefetch={false}
            aria-label={text.tafseer.open(reference)}
            onClick={handleTafseerLinkClick}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium no-underline transition-colors duration-200 hover:glass-hover text-muted hover:text-text"
          >
            <BookOpen aria-hidden="true" className="size-4" strokeWidth={2} />
            <span className="max-tablet:hidden">{text.tafseer.title}</span>
          </LocaleLink>

          <AyahActionsMenu
            ayah={ayah}
            reference={reference}
            surahName={surahName}
            surahSlug={surahSlug}
            onOpenTafseer={openTafseer}
          />
        </div>
      )}

      {
        <div
          lang="ar"
          dir="rtl"
          onClick={openTafseer}
          className={cn(
            "reader-arabic cursor-pointer font-quran transition-colors",
            isArabicHideable && "reader-arabic-hideable",
            isFlow
              ? "inline rounded-lg hover:glass-hover"
              : cn(
                  "-mx-3 rounded-2xl px-3 pb-2 text-right leading-[2.1] hover:glass-hover",
                  layoutClasses.reader.ayahArabic,
                ),
          )}
        >
          {words.map((word, wordIndex) => {
            const status = statusByWord.get(wordKey(ayahIndex, wordIndex));
            const isDone = status !== undefined;
            const isHidden = mode === "memorize" && !isRevealed && (!isDone || status === "skipped");

            return (
              <AyahWord
                key={wordIndex}
                word={word}
                status={status}
                showStatus={mode !== "read"}
                isHidden={isHidden}
                isCurrent={currentWordIndex === wordIndex}
                isReciting={recitingWordIndex === wordIndex}
              />
            );
          })}

          <AyahNumberMark number={ayah.number} reference={reference} />
        </div>
      }

      {!isFlow && (
        <p
          dir="auto"
          className={cn(
            "reader-translation mt-3 text-start leading-relaxed text-muted",
            layoutClasses.reader.translation,
          )}
        >
          {ayah.translation}
        </p>
      )}
    </div>
  );
}
