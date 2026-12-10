"use client";

import { BookOpen, Mic, Play } from "lucide-react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useLastRead } from "@/hooks/use-on-device-reading";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

import { ReadingProgress } from "./reading-progress";

/**
 * "Continue reading" (design): the last ayah read on this device, or
 * Al-Fatihah 1 on a first visit. The server renders the first-visit card,
 * so the home HTML is the same for everyone (INVARIANT 6); the device's
 * position replaces it after hydration.
 */
export function ContinueReadingCard({ surahs }: { surahs: SurahSummary[] }) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const lastRead = useLastRead();

  const surah = surahs.find((item) => item.number === lastRead?.surah) ?? surahs[0];
  if (!surah) return null;

  // Clamped: a stored position from an older data set can't overflow the bar.
  const ayah = lastRead && surah.number === lastRead.surah ? Math.min(lastRead.ayah, surah.ayahCount) : 1;
  const ayahHash = ayah > 1 ? `#ayah-${ayah}` : "";
  const resumeHref = `${routes.surah(surah.slug)}${ayahHash}`;
  const place = surah.revelationPlace === "medinan" ? text.surahs.filters.medinan : text.surahs.filters.meccan;
  const c = layoutClasses.continueReading;

  return (
    <section aria-labelledby="continue-reading" className={cn("pastel-surface text-text", c.card)}>
      <span
        aria-hidden="true"
        className={cn("pastel-chip flex items-center justify-center text-accent [grid-area:icon]", c.icon)}
      >
        <BookOpen className={c.iconGlyph} strokeWidth={1.8} />
      </span>

      <div className="min-w-0 [grid-area:text]">
        <h2
          id="continue-reading"
          className="flex items-center gap-[7px] text-xs font-semibold tracking-[0.06em] text-accent uppercase"
        >
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent" />
          {lastRead ? text.home.continueReading : text.home.startHere}
        </h2>
        <p className={cn("mt-1 truncate font-bold tracking-[-0.02em]", c.title)}>
          <span className="tablet:hidden">{surah.nameTransliterated}</span>
          <span className="max-tablet:hidden">{text.home.position(surah.nameTransliterated, ayah)}</span>
        </p>
        <p className="mt-0.5 truncate text-[13px] text-muted tablet:max-desktop:hidden">
          {surah.nameTranslated} · {place}
        </p>
      </div>

      <span
        lang="ar"
        dir="rtl"
        className={cn("justify-self-end font-quran leading-none opacity-90 [grid-area:arabic]", c.arabic)}
      >
        {surah.nameArabic}
      </span>

      <ReadingProgress
        ayah={ayah}
        total={surah.ayahCount}
        locale={locale}
        label={text.home.progress(ayah, surah.ayahCount)}
        className="[grid-area:progress]"
      />

      <div className={cn("[grid-area:actions] tablet:justify-self-end", c.actions)}>
        <Button asChild variant="gradient" className="text-[15px] tablet:px-5">
          <LocaleLink href={resumeHref}>
            <Play aria-hidden="true" className="size-3.5" fill="currentColor" />
            {text.home.resume}
          </LocaleLink>
        </Button>

        <LocaleLink
          // Opens at the same ayah: a take starts at the ayah in view (read 1-10 today, 11 tomorrow).
          href={`${routes.surahWithAi(surah.slug)}${ayahHash}`}
          className="pastel-chip inline-flex h-11 items-center justify-center gap-2 rounded-full px-[18px] text-[15px] font-semibold whitespace-nowrap text-accent no-underline transition-colors duration-200 hover:bg-(--pastel-chip-edge)"
        >
          <Mic aria-hidden="true" className="size-[17px]" strokeWidth={1.9} />
          {text.surahs.readWithAi}
        </LocaleLink>
      </div>
    </section>
  );
}
