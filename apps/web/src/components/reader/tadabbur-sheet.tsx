"use client";

import { AyahTextBlock } from "@/components/tafseer/ayah-text-block";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useUiText } from "@/i18n/ui-text/client";
import type { Ayah } from "@/types/quran";
import type { SurahInfoFile } from "@/types/tadabbur";

import { useSurahInfo } from "./hooks/use-surah-info";

interface TadabburSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ayah: Ayah;
  source: { translationId: string; translationSource: string };
  surahNumber: number;
  surahName: string;
}

/** The introduction as text: never the source's HTML, so nothing can inject markup. */
function SurahIntroduction({ info }: { info: SurahInfoFile }) {
  return (
    <div lang={info.languageCode} dir="auto" className="space-y-5 text-start text-[15px] leading-relaxed tablet:text-base">
      {info.sections.map((section, index) => (
        <section key={index}>
          {section.heading && <h4 className="mb-2 font-semibold text-text">{section.heading}</h4>}
          {section.paragraphs.map((paragraph, at) => (
            <p key={at} className="mb-3 text-muted last:mb-0">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}

/**
 * Tadabbur (reflection) on an ayah: the surah's introduction as context to
 * reflect in. Only attributed scholarly text, never AI-written, nothing worded
 * as a ruling (INVARIANT 2). Until verified introductions are published
 * (data/schemas/), it says they are coming.
 */
export function TadabburSheet({ open, onOpenChange, ayah, source, surahNumber, surahName }: TadabburSheetProps) {
  const t = useUiText().tadabbur;
  const reference = `${surahNumber}:${ayah.number}`;
  const { state, retry } = useSurahInfo(surahNumber, open);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={t.close}>
        <div className="border-b border-line px-5 pt-5 pb-4 pe-16">
          <SheetTitle className="font-heading text-xl font-semibold">{t.title}</SheetTitle>
          <SheetDescription className="mt-1 text-sm text-muted">{t.ayahHeading(surahName, reference)}</SheetDescription>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          <AyahTextBlock ayah={ayah} source={source} reference={reference} className="mb-6 border-b border-line pb-6" />

          <h3 className="font-heading text-lg font-semibold">{t.aboutSurah(surahName)}</h3>
          <p className="mt-1 mb-4 text-sm text-muted">{t.intro}</p>

          {state.status === "loading" && (
            <p role="status" className="animate-pulse text-sm text-muted">
              {t.loading}
            </p>
          )}
          {state.status === "unavailable" && <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">{t.comingSoon}</p>}
          {state.status === "failed" && (
            <div role="alert" className="flex flex-col items-start gap-3 text-sm text-muted">
              <p>{t.loadFailed}</p>
              <Button variant="fill" onClick={retry}>
                {t.retry}
              </Button>
            </div>
          )}
          {state.status === "ready" && (
            <>
              {state.isFallback && <p className="mb-4 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">{t.shownInEnglish}</p>}
              <SurahIntroduction info={state.info} />
              {/* Attribution: the introduction is its author's work (INVARIANT 1). */}
              <p dir="auto" className="mt-6 border-t border-line pt-4 text-xs text-muted">
                {t.source(state.info.source)}
              </p>
            </>
          )}

          <p className="mt-6 text-sm text-muted">{t.moreSoon}</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
