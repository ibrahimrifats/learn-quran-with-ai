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
    <section aria-labelledby="continue-reading" className="flex flex-col gap-3 rounded-[20px] bg-tint p-[18px] tablet:p-5">
      <div className="flex flex-col gap-0.5">
        <span id="continue-reading" className="text-[13px] font-semibold text-accent tablet:text-base">
          {lastRead ? text.home.continueReading : text.home.startHere}
        </span>
        <span className="text-[22px] font-bold tablet:text-[26px]">
          {text.home.position(surah.nameTransliterated, ayah)}
        </span>
      </div>

      <div className="flex gap-2 tablet:gap-2.5">
        <Button asChild variant="gradient" className="flex-1 text-[15px] tablet:h-12 tablet:flex-none tablet:px-6">
          <LocaleLink href={resumeHref}>
            <BookOpen aria-hidden="true" className="size-[18px]" />
            {text.home.resume}
          </LocaleLink>
        </Button>

        <Button asChild variant="tinted" className="flex-1 text-[15px] tablet:h-12 tablet:flex-none tablet:px-6">
          <LocaleLink href={routes.surahWithAi(surah.slug)}>
            <Mic aria-hidden="true" className="size-[18px]" />
            {text.surahs.readWithAi}
          </LocaleLink>
        </Button>
      </div>
    </section>
  );
}
