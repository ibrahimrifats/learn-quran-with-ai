import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";

import { OfflineBanner } from "@/components/layout/offline-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";
import type { Ayah, SurahDetail, Tafseer } from "@/types/quran";

import { AyahTextBlock } from "./ayah-text-block";
import { TafseerContent } from "./tafseer-content";

interface AyahTafseerScreenProps {
  surah: SurahDetail;
  ayah: Ayah;
  tafseer: Tafseer | null;
  otherTafseerLanguages: string[];
}

function AyahStepLink({
  surahSlug,
  ayahNumber,
  label,
  direction,
}: {
  surahSlug: string;
  ayahNumber: number | null;
  label: string;
  direction: "previous" | "next";
}) {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  const content = (
    <>
      {direction === "previous" && <Icon aria-hidden="true" className="size-[18px]" />}
      {label}
      {direction === "next" && <Icon aria-hidden="true" className="size-[18px]" />}
    </>
  );

  if (ayahNumber === null) {
    return (
      <Button variant="ghost" disabled>
        {content}
      </Button>
    );
  }

  return (
    <Button asChild variant="ghost">
      <LocaleLink href={routes.ayah(surahSlug, ayahNumber)} rel={direction === "previous" ? "prev" : "next"}>
        {content}
      </LocaleLink>
    </Button>
  );
}

export async function AyahTafseerScreen({ surah, ayah, tafseer, otherTafseerLanguages }: AyahTafseerScreenProps) {
  const text = await getServerUiText();
  const reference = `${surah.number}:${ayah.number}`;
  const isFirst = ayah.number === 1;
  const isLast = ayah.number === surah.ayahCount;

  return (
    <>
      <OfflineBanner message={text.offline.home} />

      <SiteHeader />

      <main className={cn(layoutClasses.pageContainer, layoutClasses.tafseerPage.column, "pt-4 pb-[72px]")}>
        <LocaleLink
          href={routes.surah(surah.slug)}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted no-underline hover:text-text"
        >
          <ChevronLeft aria-hidden="true" className="size-[18px]" />
          {text.tafseer.backToSurah(surah.nameTransliterated)}
        </LocaleLink>

        <header className="mt-2 mb-6">
          <h1 className="font-heading text-[28px] leading-tight font-bold tracking-[-0.02em] tablet:text-[34px]">
            {surah.nameTransliterated} {reference}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted">
            {surah.nameTranslated} · {text.tafseer.title}
          </p>
        </header>

        <section className="rounded-3xl border border-line bg-surface p-5 tablet:p-8">
          <AyahTextBlock ayah={ayah} reference={reference} size="large" />
        </section>

        <section aria-labelledby="tafseer-heading" className="mt-8">
          <h2 id="tafseer-heading" className="mb-4 font-heading text-[22px] font-bold tracking-[-0.01em]">
            {text.tafseer.title}
          </h2>

          <TafseerContent
            tafseer={tafseer}
            surahSlug={surah.slug}
            ayahNumber={ayah.number}
            otherLanguages={otherTafseerLanguages}
          />
        </section>

        <nav className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <AyahStepLink
            surahSlug={surah.slug}
            ayahNumber={isFirst ? null : ayah.number - 1}
            label={text.tafseer.previousAyah}
            direction="previous"
          />

          <Button asChild variant="gradient" className="max-tablet:order-last max-tablet:w-full">
            <LocaleLink href={routes.surah(surah.slug)}>
              <BookOpen aria-hidden="true" className="size-[18px]" strokeWidth={2} />
              {text.tafseer.readFullSurah}
            </LocaleLink>
          </Button>

          <AyahStepLink
            surahSlug={surah.slug}
            ayahNumber={isLast ? null : ayah.number + 1}
            label={text.tafseer.nextAyah}
            direction="next"
          />
        </nav>
      </main>

      <SiteFooter />
    </>
  );
}
