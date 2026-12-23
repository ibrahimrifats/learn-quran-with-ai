"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { AyahTextBlock } from "@/components/tafseer/ayah-text-block";
import { TafseerContent } from "@/components/tafseer/tafseer-content";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { warmBrandAssets } from "@/lib/brand/brand-assets";
import type { Ayah, SurahDetail, Tafseer } from "@/types/quran";

import type { SurahTafseerStatus } from "./hooks/use-surah-tafseer";
import { TafseerPicker } from "./tafseer-picker";

interface TafseerSheetProps {
  surah: SurahDetail;
  ayah: Ayah | null;
  tafseer: Tafseer | null;
  /** The surah's tafseer loads when the sheet first opens. */
  status: SurahTafseerStatus;
  onRetry: () => void;
  otherTafseerLanguages: string[];
  /** The tafseer the reader chose; null for their language's own. */
  sourceId: string | null;
  onChooseSource: (sourceId: string | null) => void;
  onClose: () => void;
}

function TafseerBody({ status, onRetry, children }: { status: SurahTafseerStatus; onRetry: () => void; children: ReactNode }) {
  const text = useUiText();

  if (status === "ready") return children;

  if (status === "failed") {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 text-sm text-muted">
        <p>{text.tafseer.loadFailed}</p>
        <Button variant="ghost" onClick={onRetry}>
          {text.tafseer.retry}
        </Button>
      </div>
    );
  }

  return (
    <p role="status" className="animate-pulse text-sm text-muted">
      {text.tafseer.loading}
    </p>
  );
}

export function TafseerSheet({ surah, ayah, tafseer, status, onRetry, otherTafseerLanguages, sourceId, onChooseSource, onClose }: TafseerSheetProps) {
  const text = useUiText();
  const reference = ayah ? `${surah.number}:${ayah.number}` : "";
  const isOpen = ayah !== null;
  const mayShowComingSoon = otherTafseerLanguages.length > 0;

  // The "coming soon" card appears only after the slide-in and the tafseer
  // request; starting its picture and font now, they are ready by then.
  useEffect(() => {
    if (isOpen && mayShowComingSoon) warmBrandAssets("tafseerCard");
  }, [isOpen, mayShowComingSoon]);

  return (
    <Sheet open={isOpen} onOpenChange={(isOpen) => !isOpen && onClose()}>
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
              <AyahTextBlock ayah={ayah} source={surah} reference={reference} className="mb-6 border-b border-line pb-6" />

              <TafseerPicker chosenId={sourceId} shown={tafseer} onChoose={onChooseSource} />

              <TafseerBody status={status} onRetry={onRetry}>
                <TafseerContent
                  tafseer={tafseer}
                  surahSlug={surah.slug}
                  ayahNumber={ayah.number}
                  otherLanguages={otherTafseerLanguages}
                />
              </TafseerBody>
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
