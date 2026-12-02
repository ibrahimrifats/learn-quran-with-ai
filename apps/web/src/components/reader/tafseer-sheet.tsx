"use client";

import { ArrowRight } from "lucide-react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { AyahTextBlock } from "@/components/tafseer/ayah-text-block";
import { TafseerContent } from "@/components/tafseer/tafseer-content";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import type { Ayah, SurahDetail, Tafseer } from "@/types/quran";

interface TafseerSheetProps {
  surah: SurahDetail;
  ayah: Ayah | null;
  tafseer: Tafseer | null;
  otherTafseerLanguages: string[];
  onClose: () => void;
}

export function TafseerSheet({ surah, ayah, tafseer, otherTafseerLanguages, onClose }: TafseerSheetProps) {
  const text = useUiText();
  const reference = ayah ? `${surah.number}:${ayah.number}` : "";

  return (
    <Sheet open={ayah !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent closeLabel={text.tafseer.close}>
        {ayah && (
          <>
            <div className="border-b border-line px-5 pt-5 pb-4 pr-16">
              <SheetTitle className="font-heading text-xl font-semibold">{text.tafseer.title}</SheetTitle>
              <SheetDescription className="mt-1 text-sm text-muted">
                {text.tafseer.ayahHeading(surah.nameTransliterated, reference)}
              </SheetDescription>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
              <AyahTextBlock ayah={ayah} reference={reference} className="mb-6 border-b border-line pb-6" />

              <TafseerContent
                tafseer={tafseer}
                surahSlug={surah.slug}
                ayahNumber={ayah.number}
                otherLanguages={otherTafseerLanguages}
              />
            </div>

            <div className="border-t border-line px-5 py-4">
              <Button asChild variant="ghost" className="w-full">
                <LocaleLink href={routes.ayah(surah.slug, ayah.number)}>
                  {text.tafseer.openFullPage}
                  <ArrowRight aria-hidden="true" className="size-[18px]" strokeWidth={2} />
                </LocaleLink>
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
