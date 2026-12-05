"use client";

import { BookOpen, Mic } from "lucide-react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site-navigation";
import { useLastRead } from "@/hooks/use-on-device-reading";
import { useUiText } from "@/i18n/ui-text/client";
import type { SurahSummary } from "@/types/quran";

/**
 * "Continue reading" (design): the last ayah read on this device, or
 * Al-Fatihah 1 on a first visit. The server renders the first-visit card,
 * so the home HTML is the same for everyone (INVARIANT 6).
 */
export function ContinueReadingCard({ surahs }: { surahs: SurahSummary[] }) {
  const text = useUiText();
  const lastRead = useLastRead();

  const surah = surahs.find((item) => item.number === lastRead?.surah) ?? surahs[0];
  if (!surah) return null;

  const ayah = lastRead && surah.number === lastRead.surah ? lastRead.ayah : 1;
  const resumeHref = ayah > 1 ? `${routes.surah(surah.slug)}#ayah-${ayah}` : routes.surah(surah.slug);

  return (
    <section
      aria-labelledby="continue-reading"
      className="flex flex-col gap-3 rounded-[20px] bg-tint p-4 tablet:flex-row tablet:items-center tablet:gap-4 tablet:py-3 tablet:ps-5 tablet:pe-3"
    >
      {/* One line: label and position share a baseline, truncating before the buttons wrap. */}
      <div className="flex min-w-0 flex-1 items-baseline gap-2">
        <span id="continue-reading" className="shrink-0 text-[13px] font-semibold text-accent tablet:text-sm">
          {lastRead ? text.home.continueReading : text.home.startHere}
        </span>
        <span className="truncate text-[17px] font-bold tablet:text-lg">
          {text.home.position(surah.nameTransliterated, ayah)}
        </span>
      </div>

      <div className="flex shrink-0 gap-2">
        <Button asChild variant="gradient" className="flex-1 text-[15px] tablet:flex-none tablet:px-5">
          <LocaleLink href={resumeHref}>
            <BookOpen aria-hidden="true" className="size-[18px]" />
            {text.home.resume}
          </LocaleLink>
        </Button>

        <Button asChild variant="tinted" className="flex-1 text-[15px] tablet:flex-none tablet:px-5">
          <LocaleLink href={routes.surahWithAi(surah.slug)}>
            <Mic aria-hidden="true" className="size-[18px]" />
            {text.surahs.readWithAi}
          </LocaleLink>
        </Button>
      </div>
    </section>
  );
}
