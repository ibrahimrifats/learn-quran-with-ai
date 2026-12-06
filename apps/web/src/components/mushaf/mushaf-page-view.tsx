"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ClipboardEvent, type MouseEvent } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { mushafFontFamily, mushafFontUrl } from "@/lib/mushaf/mushaf-config";
import { cn } from "@/lib/utils";
import type { MushafId, MushafPageData } from "@/types/mushaf";

import { MushafLines } from "./mushaf-lines";
import { useMushafFit } from "./use-mushaf-fit";
import { usePageFlip } from "./use-page-flip";

export type MushafPageViewProps = MushafPageData;

/** Sizes follow the page width (cqw): the page is a fixed shape at any width. */
const PAGE_STYLE = {
  "--mushaf-row": "10.6cqw",
  fontSize: "calc(var(--mushaf-fit, 1) * 5.5cqw)",
} as React.CSSProperties;

/** Madani glyphs carry their own spacing; IndoPak words need a real word space. */
const WORD_GAP = { madani: "0.12em", indopak: "0.3em" } as const;

const AYAH_HASH = /^#(\d{1,3}):(\d{1,3})$/;

/**
 * One printed mushaf page: header (surah, juz, page), the 15 lines, page
 * turning, and a bar for the tapped ayah. Remounted for every page (keyed by
 * the route), so its state never leaks into the next page.
 */
export function MushafPageView(props: MushafPageViewProps) {
  const { mushaf, page, pageCount, linesPerPage, juz, lines, surahs, basmalah, ayahTexts, source } = props;
  const text = useUiText();
  const t = text.mushaf;
  const rootRef = useRef<HTMLDivElement>(null);
  const fontFamily = mushafFontFamily(mushaf, page);
  const { state } = useMushafFit(rootRef, fontFamily, page <= 2);
  // undefined: the reader has not tapped yet, so the ayah from the URL (if any) is marked.
  const [tappedAyah, setSelectedAyah] = useState<string | null | undefined>(undefined);
  const hashAyah = useHashAyah(ayahTexts);
  const selectedAyah = tappedAyah === undefined ? hashAyah : tappedAyah;

  // Arriving with "#2:255" keeps the previous page's scroll position (no element has that id): bring the ayah into view.
  useEffect(() => {
    if (!hashAyah || state !== "ready") return;
    rootRef.current?.querySelector(`[data-ayah="${hashAyah}"]`)?.scrollIntoView({ block: "center" });
  }, [hashAyah, state]);

  const fontUrl = useCallback((target: number) => mushafFontUrl(mushaf, target), [mushaf]);
  usePageFlip({ mushaf, page, pageCount, fontUrl, swipeTargetRef: rootRef });

  const handleTap = (event: MouseEvent<HTMLDivElement>) => {
    const word = (event.target as HTMLElement).closest<HTMLElement>("[data-ayah]");
    const key = word?.dataset.ayah;
    if (key) setSelectedAyah(key === selectedAyah ? null : key);
  };

  // Glyph codes mean nothing outside this font: copy the ayat as Arabic text instead.
  const handleCopy = (event: ClipboardEvent<HTMLDivElement>) => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;
    const keys = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-ayah]") ?? [])]
      .filter((word) => selection.containsNode(word, true))
      .map((word) => word.dataset.ayah!)
      .filter((key, index, all) => all.indexOf(key) === index);
    if (keys.length === 0) return;
    event.preventDefault();
    event.clipboardData.setData("text/plain", keys.map((key) => ayahTexts[key]).filter(Boolean).join(" "));
  };

  const surahNames = [...new Set(Object.values(surahs).map((surah) => surah.name))].join(" · ");
  const selected = selectedAyah ? selectedAyah.split(":").map(Number) : null;
  const selectedSurah = selected ? surahs[selected[0]] : null;

  const fontFace = `@font-face{font-family:"${fontFamily}";src:url("${mushafFontUrl(mushaf, page)}") format("woff2");font-display:block}`;

  return (
    <div className="mx-auto flex w-full flex-col items-center px-3 pb-24 tablet:pb-10">
      <style>{fontFace}</style>
      {/* Without JavaScript the page is shown as laid out by CSS alone. */}
      <noscript>
        <style>{`[data-mushaf-root] [data-mushaf-page]{visibility:visible!important}`}</style>
      </noscript>

      <nav dir="rtl" aria-label={t.pageOf(page, pageCount)} className="flex w-full max-w-xl items-center justify-between gap-2 py-3">
        <FlipLink mushaf={mushaf} target={page - 1} pageCount={pageCount} label={t.previous}>
          <ChevronRight aria-hidden="true" className="size-5" />
        </FlipLink>
        <div dir="auto" className="min-w-0 text-center">
          <h1 className="truncate text-[15px] font-semibold">{surahNames}</h1>
          <p className="text-xs text-muted">
            {t.juz(juz)} · {t.pageOf(page, pageCount)}
          </p>
        </div>
        <FlipLink mushaf={mushaf} target={page + 1} pageCount={pageCount} label={t.next}>
          <ChevronLeft aria-hidden="true" className="size-5" />
        </FlipLink>
      </nav>

      <div
        ref={rootRef}
        data-mushaf-root=""
        dir="rtl"
        lang="ar"
        onClick={handleTap}
        onCopy={handleCopy}
        className="@container relative w-full touch-pan-y rounded-2xl border border-line bg-surface px-[4%] py-[3%] shadow-elevation"
        style={{ maxWidth: "min(36rem, calc((100dvh - 11rem) / 1.7))" }}
      >
        <div
          className={cn("[&_[data-mushaf-page]]:transition-opacity", state !== "ready" && "[&_[data-mushaf-page]]:invisible")}
          style={{ ...PAGE_STYLE, ["--mushaf-gap" as string]: WORD_GAP[mushaf] }}
        >
          <MushafLines
            mushaf={mushaf}
            page={page}
            lines={lines}
            linesPerPage={linesPerPage}
            fontFamily={fontFamily}
            surahs={surahs}
            basmalah={basmalah}
            selectedAyah={selectedAyah}
          />
        </div>

        {state === "loading" && (
          <div aria-hidden="true" className="absolute inset-[5%] animate-pulse rounded-xl bg-surface-2/70 motion-reduce:animate-none" />
        )}
        {state === "failed" && (
          <div role="alert" className="absolute inset-0 grid place-items-center p-6 text-center" dir="auto" lang="">
            <div>
              <p className="text-sm text-muted">{t.loadFailed}</p>
              <button type="button" onClick={() => window.location.reload()} className="mt-3 text-sm font-medium text-accent hover:underline">
                {t.retry}
              </button>
            </div>
          </div>
        )}

        {/* What screen readers read: the ayat as Arabic text, not glyph codes. */}
        <div className="sr-only">
          {Object.entries(ayahTexts).map(([key, ayah]) => (
            <p key={key}>
              {ayah} ({key})
            </p>
          ))}
        </div>
      </div>

      <p className="mt-3 max-w-xl text-center text-xs text-muted">{t.source(source)}</p>

      {selected && selectedSurah && (
        <div
          role="dialog"
          aria-label={selectedAyah!}
          className="glass fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-md items-center gap-3 rounded-[20px] p-2 ps-4 shadow-elevation tablet:bottom-6"
        >
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {selectedSurah.name} {selectedAyah}
          </span>
          <LocaleLink
            href={`${routes.surah(selectedSurah.slug)}#ayah-${selected[1]}`}
            className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            {t.readWithTranslation}
          </LocaleLink>
          <button
            type="button"
            onClick={() => setSelectedAyah(null)}
            aria-label={t.close}
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function FlipLink({
  mushaf,
  target,
  pageCount,
  label,
  children,
}: {
  mushaf: MushafId;
  target: number;
  pageCount: number;
  label: string;
  children: React.ReactNode;
}) {
  const className = "grid size-11 shrink-0 place-items-center rounded-full bg-surface text-accent hover:bg-surface-2";
  if (target < 1 || target > pageCount) return <span aria-hidden="true" className={cn(className, "opacity-30")}>{children}</span>;
  return (
    <LocaleLink href={routes.mushafPage(mushaf, target)} aria-label={label} title={label} className={className}>
      {children}
    </LocaleLink>
  );
}

const subscribeToHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/** "/mushaf/madani/50#2:255" (from "Open in mushaf"): that ayah, if it is on this page. */
function useHashAyah(ayahTexts: Record<string, string>) {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "");
  const match = AYAH_HASH.exec(hash);
  const key = match ? `${match[1]}:${match[2]}` : null;
  return key && ayahTexts[key] ? key : null;
}
