import { BookOpen, Bookmark, Eye, RotateCcw } from "lucide-react";
import { memo, type MouseEvent } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { AyahNotes } from "@/components/quran/ayah-notes";
import { AyahNumberMark } from "@/components/quran/ayah-number-mark";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useIsAyahSaved } from "@/hooks/use-on-device-reading";
import { useUiText } from "@/i18n/ui-text/client";
import type { ReaderMode, ReaderView } from "@/lib/reader/reader-types";
import { statusAt } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";
import { joinTransliteration } from "@/lib/reader/word-data";
import type { Ayah } from "@/types/quran";

import { AyahActionsMenu } from "./ayah-actions/ayah-actions-menu";
import { useRecitingWordIndex } from "./audio/ayah-audio-context";
import { AyahPlayButton } from "./audio/ayah-play-button";
import { AyahGrammarButton, AyahTadabburButton } from "./ayah-grammar-button";
import { AyahWord } from "./ayah-word";

interface AyahItemProps {
  ayah: Ayah;
  ayahIndex: number;
  words: string[];
  /** Per word, same indexes as `words`; undefined when off or not loaded. */
  transliteration: (string | null)[] | undefined;
  glosses: (string | null)[] | undefined;
  surahNumber: number;
  surahSlug: string;
  surahName: string;
  translationId: string;
  /** The translation's credit line. */
  translationSource: string;
  mode: ReaderMode;
  view: ReaderView;
  /** This ayah's word statuses in the current take (see statusLinesByAyah); undefined before any is heard. */
  statusLine: string | undefined;
  currentWordIndex: number | null;
  isRevealed: boolean;
  isPeeked: boolean;
  onTogglePeek: (ayahIndex: number) => void;
  /** A mic mode with no take running: an ayah with a mistake offers "Read again". */
  canReadAgain: boolean;
  onReadAgain: (ayahIndex: number) => void;
  onOpenTafseer: (ayahIndex: number) => void;
}

/** A wrong or skipped word in the ayah's status line (see statusLinesByAyah). */
const HAS_MISTAKE = /[ws]/;

/**
 * One ayah. Memoised, and every prop is either a primitive or kept stable by
 * the reader, so in a 286-ayah surah a recognised word, a bookmark or a play
 * press re-renders only the ayat it touches.
 */
export const AyahItem = memo(function AyahItem({
  ayah,
  ayahIndex,
  words,
  transliteration,
  glosses,
  surahNumber,
  surahSlug,
  surahName,
  translationId,
  translationSource,
  mode,
  view,
  statusLine,
  currentWordIndex,
  isRevealed,
  isPeeked,
  onTogglePeek,
  canReadAgain,
  onReadAgain,
  onOpenTafseer,
}: AyahItemProps) {
  const text = useUiText();
  const reference = `${surahNumber}:${ayah.number}`;
  const recitingWordIndex = useRecitingWordIndex(reference);
  const isSaved = useIsAyahSaved(surahNumber, ayah.number);
  const isFlow = view === "flow";
  // "Hide Arabic" (a CSS setting) applies to reading only: AI practice and
  // memorizing need the Arabic on screen to follow the reciter's words.
  const isArabicHideable = !isFlow && mode === "read";
  // Memorizing hides the words; their meaning or sound would give them away.
  const isWordHelpHidden = isFlow || (mode === "memorize" && !isRevealed);
  const wordGlosses = isWordHelpHidden ? undefined : glosses;
  const transliterationLine = isWordHelpHidden || !transliteration ? "" : joinTransliteration(transliteration);
  const showReadAgain = canReadAgain && statusLine !== undefined && HAS_MISTAKE.test(statusLine);

  // Tafseer opens only from its own controls: the Arabic text stays free for
  // reading and for tapping words in Read with AI.
  const openTafseer = () => onOpenTafseer(ayahIndex);

  const handleTafseerLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const opensNewTab = event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;
    if (opensNewTab) return;

    event.preventDefault();
    openTafseer();
  };

  return (
    <div
      id={`ayah-${ayah.number}`}
      data-ayah-index={ayahIndex}
      data-ayah-number={ayah.number}
      className={cn(isFlow ? "inline" : "ayah-row block scroll-mt-4 border-b border-line py-5 last:border-b-0 tablet:py-6")}
    >
      {!isFlow && (
        // Its own row with a fixed gap: waqf marks and harakat rise above the
        // Arabic line box, so an inline pill would collide with them.
        <div className="mb-4 flex">
          <span className="inline-flex h-7 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-sm font-medium text-muted tabular-nums">
            {reference}
            {isSaved && (
              <Bookmark role="img" aria-label={text.ayahMenu.saved} className="size-3.5 fill-current text-accent" />
            )}
          </span>
        </div>
      )}

      {
        <div
          lang="ar"
          dir="rtl"
          className={cn(
            "reader-arabic font-quran",
            isArabicHideable && "reader-arabic-hideable",
            isFlow ? "inline" : cn("pb-2 text-right", layoutClasses.reader.ayahArabic),
          )}
        >
          {words.map((word, wordIndex) => {
            const status = statusAt(statusLine, wordIndex);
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
                gloss={wordGlosses?.[wordIndex] ?? null}
              />
            );
          })}

          {isFlow ? (
            // Flow view has no action row, so the ayah's number is its way into tafseer.
            <button
              type="button"
              aria-label={text.tafseer.open(reference)}
              onClick={openTafseer}
              className="rounded-lg transition-colors hover:glass-hover"
            >
              <AyahNumberMark number={ayah.number} reference={reference} />
            </button>
          ) : (
            <AyahNumberMark number={ayah.number} reference={reference} />
          )}
        </div>
      }

      {transliterationLine && (
        <p lang="ar-Latn" dir="ltr" className={cn("text-start leading-relaxed text-muted italic", layoutClasses.reader.transliteration)}>
          {transliterationLine}
        </p>
      )}

      {!isFlow && (
        <p
          dir="auto"
          className={cn("reader-translation text-start leading-relaxed text-muted", layoutClasses.reader.translation)}
        >
          {ayah.translation}
        </p>
      )}
      {!isFlow && ayah.footnotes && (
        <div className="reader-translation">
          <AyahNotes footnotes={ayah.footnotes} />
        </div>
      )}

      {/* Actions sit right after the translation, as in the design. */}
      {!isFlow && (
        <div className="-ms-2.5 mt-2 flex flex-wrap items-center gap-1">
          {/* First in the row: after a mistake, reading the ayah again is the next step. */}
          {showReadAgain && (
            <button
              type="button"
              aria-label={text.mic.readAgainLabel(reference)}
              onClick={() => onReadAgain(ayahIndex)}
              className={cn(layoutClasses.reader.ayahAction, layoutClasses.reader.readAgain)}
            >
              <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} />
              <span aria-hidden="true">{text.mic.readAgain}</span>
            </button>
          )}

          <AyahPlayButton surah={surahNumber} ayah={ayah.number} reference={reference} />

          <LocaleLink
            href={routes.ayah(surahSlug, ayah.number)}
            prefetch={false}
            aria-label={text.tafseer.open(reference)}
            onClick={handleTafseerLinkClick}
            className={layoutClasses.reader.ayahAction}
          >
            <BookOpen aria-hidden="true" className="size-4" strokeWidth={2} />
            <span aria-hidden="true">{text.tafseer.title}</span>
          </LocaleLink>

          <AyahGrammarButton ayah={ayah} surahNumber={surahNumber} surahName={surahName} />

          <AyahTadabburButton
            ayah={ayah}
            surahNumber={surahNumber}
            surahName={surahName}
            translationId={translationId}
            translationSource={translationSource}
          />

          {mode === "memorize" && (
            <button
              type="button"
              aria-label={text.reader.peekLabel(reference)}
              aria-pressed={isPeeked}
              onClick={() => onTogglePeek(ayahIndex)}
              className={cn(layoutClasses.reader.ayahAction, "text-accent")}
            >
              <Eye aria-hidden="true" className="size-4" strokeWidth={2} />
              <span aria-hidden="true">{isPeeked ? text.reader.hide : text.reader.peek}</span>
            </button>
          )}

          <AyahActionsMenu
            ayah={ayah}
            translationSource={translationSource}
            surahNumber={surahNumber}
            reference={reference}
            surahName={surahName}
            surahSlug={surahSlug}
            onOpenTafseer={openTafseer}
          />
        </div>
      )}
    </div>
  );
});
