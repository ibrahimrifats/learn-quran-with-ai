import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";
import type { MushafId, MushafLine, MushafSurahInfo, MushafWord } from "@/types/mushaf";

interface MushafLinesProps {
  mushaf: MushafId;
  page: number;
  lines: MushafLine[];
  linesPerPage: number;
  fontFamily: string;
  surahs: Record<number, MushafSurahInfo>;
  /** Basmalah as published in this mushaf's script (al-Fatihah 1:1). */
  basmalah: string;
  selectedAyah: string | null;
}

const ayahKey = (word: MushafWord) => `${word[0]}:${word[1]}`;

/**
 * The page itself: a fixed grid of `linesPerPage` rows sized by the page
 * width (cqw), so loading the font or fitting the lines never changes its
 * height (no layout shift). Each text line is one row; its words sit in an
 * inline box that use-mushaf-fit.ts measures, then spreads across the line
 * or centres it, as in print.
 *
 * Glyph words are hidden from screen readers: the page view adds the ayat
 * as real Arabic text for them (see MushafPageView).
 */
export function MushafLines({ mushaf, page, lines, linesPerPage, fontFamily, surahs, basmalah, selectedAyah }: MushafLinesProps) {
  // The opening pages are a short block centred on the page, as in print.
  const isOpening = page <= 2;
  const offset = isOpening ? Math.floor((linesPerPage - lines.length) / 2) : 0;
  const scriptFont: CSSProperties = { fontFamily: `"${fontFamily}"` };

  return (
    <div
      aria-hidden="true"
      data-mushaf-page=""
      className="grid"
      style={{ gridTemplateRows: `repeat(${linesPerPage}, var(--mushaf-row))` }}
    >
      {lines.map((line) => {
        const row = { gridRow: line.line + offset };

        if (line.type === "surah-name") {
          const surah = surahs[line.surah];
          return (
            <div key={line.line} style={row} className="flex items-center justify-center px-[4%]">
              <div className="flex h-[78%] w-full items-center justify-center rounded-lg border-[3px] border-double border-accent/50 bg-accent/5 font-quran text-[0.78em]">
                سُورَةُ {surah?.nameArabic ?? line.surah}
              </div>
            </div>
          );
        }

        if (line.type === "basmalah") {
          return (
            <div
              key={line.line}
              style={{ ...row, ...(mushaf === "indopak" ? scriptFont : undefined) }}
              className={cn("flex items-center justify-center text-[0.85em]", mushaf === "madani" && "font-quran")}
            >
              {basmalah}
            </div>
          );
        }

        return (
          <div key={line.line} data-mushaf-line="" style={row} className="flex items-center justify-center overflow-visible">
            <span
              data-mushaf-words=""
              style={scriptFont}
              className="inline-flex items-center gap-[var(--mushaf-gap)] whitespace-nowrap data-[spread]:w-full data-[spread]:justify-between"
            >
              {line.words.map((word) => {
                const key = ayahKey(word);
                return (
                  <span
                    key={`${key}:${word[2]}`}
                    data-ayah={key}
                    className={cn(
                      "cursor-pointer rounded-[0.15em] transition-colors",
                      key === selectedAyah ? "bg-accent/20 text-accent" : "hover:bg-accent/10",
                    )}
                  >
                    {word[4]}
                  </span>
                );
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}
