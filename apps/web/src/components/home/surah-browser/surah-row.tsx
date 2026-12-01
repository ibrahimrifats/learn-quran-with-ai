import { BookOpen, Sparkle } from "lucide-react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

import { SurahNumberBadge } from "./surah-number-badge";

export const surahRowGrid = cn(
  "grid items-center gap-x-3.5 gap-y-2.5 px-4 desktop:gap-4 desktop:px-6",
  "grid-cols-[44px_minmax(0,1fr)_auto]",
  "[grid-template-areas:'num_name_ar'_'meta_meta_meta'_'acts_acts_acts']",
  "tablet:[grid-template-areas:'num_name_ar'_'._meta_acts']",
  "desktop:[grid-template-areas:none]",
  layoutClasses.surahTable.columns,
);

interface SurahRowProps {
  surah: SurahSummary;
  isAiAvailable: boolean;
}

export function SurahRow({ surah, isAiAvailable }: SurahRowProps) {
  const text = useUiText();
  const isMedinan = surah.revelationPlace === "medinan";

  return (
    <div
      className={cn(
        "group relative cursor-pointer border-b border-line py-4 last:border-b-0 hover:bg-surface-2 desktop:py-0",
        "has-[a[data-row-link]:focus-visible]:bg-surface-2 has-[a[data-row-link]:focus-visible]:outline-2 has-[a[data-row-link]:focus-visible]:-outline-offset-2 has-[a[data-row-link]:focus-visible]:outline-accent",
        surahRowGrid,
        layoutClasses.surahTable.rowMinHeight,
      )}
    >
      <SurahNumberBadge number={surah.number} className="[grid-area:num] desktop:[grid-area:auto]" />

      <div className="min-w-0 [grid-area:name] desktop:[grid-area:auto]">
        {/* Stretched link: its ::after covers the whole row, so the row clicks
            like one button while staying a single valid, crawlable <a>. */}
        <LocaleLink
          href={routes.surah(surah.slug)}
          data-row-link
          className="block font-heading text-lg font-semibold tracking-[-0.01em] text-text no-underline outline-none after:absolute after:inset-0 after:content-['']"
        >
          {surah.nameTransliterated}
        </LocaleLink>
        <div className="mt-0.5 text-sm text-muted">{surah.nameTranslated}</div>
      </div>

      <div
        lang="ar"
        dir="rtl"
        className={cn(
          "text-right font-arabic leading-[1.3] text-gold [grid-area:ar] desktop:[grid-area:auto]",
          layoutClasses.surahTable.arabicName,
        )}
      >
        {surah.nameArabic}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 [grid-area:meta] desktop:contents">
        <div className="text-[15px] font-medium tabular-nums">
          {surah.ayahCount}
          <span className="text-muted desktop:hidden"> {text.surahs.ayatUnit}</span>
        </div>

        <div>
          <span
            className={cn(
              "inline-flex min-h-7 items-center rounded-full border px-2.5 text-sm font-semibold",
              isMedinan
                ? "border-transparent bg-tint text-accent"
                : "border-line-2 text-muted",
            )}
          >
            {isMedinan ? text.surahs.filters.medinan : text.surahs.filters.meccan}
          </span>
        </div>

        <div className="text-[15px] text-muted tabular-nums">
          <span className="desktop:hidden">{text.surahs.juzPrefix} </span>
          {surah.juz}
        </div>
      </div>

      <div className="relative z-10 flex gap-2 [grid-area:acts] max-tablet:*:flex-1 max-tablet:*:px-2 max-tablet:*:text-sm tablet:justify-end desktop:[grid-area:auto]">
        <Button asChild variant="ghost" size="compact">
          <LocaleLink href={routes.surah(surah.slug)} aria-label={text.surahs.startReadingLabel(surah.nameTransliterated)}>
            <BookOpen aria-hidden="true" className="size-[18px]" strokeWidth={2} />
            {text.surahs.startReading}
          </LocaleLink>
        </Button>

        <Button asChild variant="gradient" size="compact">
          <LocaleLink
            href={routes.surahWithAi(surah.slug)}
            aria-label={text.surahs.readWithAiLabel(surah.nameTransliterated)}
            aria-disabled={!isAiAvailable}
            tabIndex={isAiAvailable ? undefined : -1}
          >
            <Sparkle aria-hidden="true" className="size-[18px]" fill="currentColor" strokeWidth={0} />
            {text.surahs.readWithAi}
          </LocaleLink>
        </Button>
      </div>
    </div>
  );
}
