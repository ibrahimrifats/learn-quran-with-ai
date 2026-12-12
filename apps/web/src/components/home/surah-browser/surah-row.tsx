import { memo } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

/**
 * One surah (design): number, name, "meaning · N ayat · place", Arabic name.
 * The whole row is one link; Read with AI is in the reader's mode switch.
 */
export const SurahRow = memo(function SurahRow({ surah }: { surah: SurahSummary }) {
  const text = useUiText();
  const place = surah.revelationPlace === "medinan" ? text.surahs.filters.medinan : text.surahs.filters.meccan;

  return (
    <LocaleLink
      href={routes.surah(surah.slug)}
      aria-label={text.surahs.startReadingLabel(surah.nameTransliterated)}
      className={cn(
        "flex items-center gap-3 px-4 text-text no-underline transition-colors [content-visibility:auto] [contain-intrinsic-size:auto_68px] hover:bg-surface-2",
        layoutClasses.surahList.row,
      )}
    >
      <span className="w-7 shrink-0 text-[15px] font-semibold text-muted tabular-nums">{surah.number}</span>

      <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-2.5">
        <span className="truncate text-[17px] font-semibold">{surah.nameTransliterated}</span>
        <span className="truncate text-[13px] text-muted">
          {surah.nameTranslated} · {surah.ayahCount} {text.surahs.ayatUnit} · {place}
        </span>
      </span>

      <span lang="ar" dir="rtl" className="shrink-0 font-quran text-[22px] leading-none">
        {surah.nameArabic}
      </span>
    </LocaleLink>
  );
});
