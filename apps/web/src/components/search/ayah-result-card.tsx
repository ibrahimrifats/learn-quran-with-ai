"use client";

import { ArrowRight, BookOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site-navigation";
import { clientServices } from "@/data/client-services";
import type { AyahPreview } from "@/data/ports/search-ports";
import { useUiText } from "@/i18n/ui-text/client";
import type { SurahSummary } from "@/types/quran";

import { SearchHeading } from "./search-row";

// Waits for typing to pause, so "2:2", "2:25", "2:255" fetch once, not three times.
const PREVIEW_DELAY_MS = 250;

type PreviewState = { key: string; preview: AyahPreview | null; failed: boolean };

function useAyahPreview(surah: number, ayah: number, translationId: string) {
  const key = `${translationId}/${surah}:${ayah}`;
  const [state, setState] = useState<PreviewState | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      clientServices.ayahPreview
        .load(surah, ayah, translationId)
        .then((preview) => !cancelled && setState({ key, preview, failed: false }))
        .catch(() => !cancelled && setState({ key, preview: null, failed: true }));
    }, PREVIEW_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [surah, ayah, translationId, key]);

  // A result for an earlier query is never shown for this one.
  return state?.key === key ? state : null;
}

interface AyahResultCardProps {
  surah: SurahSummary;
  ayah: number;
  translationId: string;
}

/** "2:255" (design): the ayah in Arabic with its translation, and buttons to read it or its tafseer. */
export function AyahResultCard({ surah, ayah, translationId }: AyahResultCardProps) {
  const text = useUiText();
  const state = useAyahPreview(surah.number, ayah, translationId);
  const ref = `${surah.number}:${ayah}`;

  return (
    <section>
      <SearchHeading>{text.search.sectionAyah}</SearchHeading>
      <div className="pastel-surface rounded-3xl p-[18px] text-text">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold tracking-[0.06em] text-accent uppercase">{text.search.sectionGoTo}</span>
          <span className="pastel-chip inline-flex h-[26px] items-center rounded-full px-2.5 text-[13px] font-semibold text-accent">
            {surah.nameTransliterated} {ref}
          </span>
        </div>

        {/* aria-live: screen readers hear the ayah once it arrives. */}
        <div aria-live="polite" className="mt-4 min-h-[88px]">
          {state?.preview ? (
            <>
              <p lang="ar" dir="rtl" className="line-clamp-3 font-quran text-[27px] leading-[1.9]">
                {state.preview.arabic}
              </p>
              {state.preview.translation && (
                <p className="mt-2 line-clamp-3 text-sm leading-normal text-muted">{state.preview.translation}</p>
              )}
              {state.preview.credit && (
                <p className="mt-1.5 text-xs text-muted">{text.reader.translationCredit(state.preview.credit)}</p>
              )}
            </>
          ) : state?.failed ? (
            <p className="text-sm text-muted">{text.search.previewError}</p>
          ) : (
            <div aria-hidden="true" className="flex animate-pulse flex-col gap-3 motion-reduce:animate-none">
              <span className="ms-auto h-6 w-4/5 rounded-full bg-(--pastel-chip)" />
              <span className="h-3.5 w-full rounded-full bg-(--pastel-chip)" />
              <span className="h-3.5 w-2/3 rounded-full bg-(--pastel-chip)" />
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2.5">
          <Button asChild variant="gradient" className="flex-1 text-[15px]">
            <LocaleLink href={`${routes.surah(surah.slug)}#ayah-${ayah}`} data-search-option="" data-recent={ref}>
              <BookOpen aria-hidden="true" className="size-[17px]" strokeWidth={1.9} />
              {text.search.readAyah}
            </LocaleLink>
          </Button>
          <LocaleLink
            href={routes.ayah(surah.slug, ayah)}
            data-search-option=""
            data-recent={ref}
            className="pastel-chip inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold text-accent no-underline transition-colors duration-200 hover:bg-(--pastel-chip-edge)"
          >
            {text.search.tafseer}
            <ArrowRight aria-hidden="true" className="size-[15px] rtl:rotate-180" strokeWidth={1.9} />
          </LocaleLink>
        </div>
      </div>
    </section>
  );
}
