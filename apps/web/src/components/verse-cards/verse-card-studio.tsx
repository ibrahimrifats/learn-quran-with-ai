"use client";

import { ChevronDown, Download, LoaderCircle, Share2, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { withLocale } from "@/lib/locale-path";
import { parseCardReference } from "@/lib/verse-cards/card-reference";
import { cardPreferencesStore, type CardPreferences } from "@/lib/verse-cards/card-preferences";
import { NOOR_WIDTH, type CardOptions, type CardQuality } from "@/lib/verse-cards/card-types";
import { countArabicLetters, LONG_AYAH_LETTERS } from "@/lib/verse-cards/fit";
import { DEFAULT_TEXT_OFFSETS } from "@/lib/verse-cards/text-positions";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

import "./ayah-canvas/ayah-canvas.css";
import { cardFontVariables } from "./card-fonts";
import { CardControls } from "./card-controls";
import { CardGallery } from "./card-gallery";
import { CARD_TEMPLATES, findCardTemplate, type CardTemplate } from "./card-registry";
import { DraggableCardPreview } from "./draggable-card-preview";
import { cardFileName, exportCard, shareOrDownload } from "./export-card";
import { useCardVerse } from "./use-card-verse";
import { VersePicker } from "./verse-picker";

/** Ash-Sharh 94:5, "with hardship comes ease": the verse shown before any is chosen. */
const DEFAULT_REFERENCE = { surah: 94, ayah: 5 };
const MODES = ["image", "animated"] as const;

const subscribeToNothing = () => () => {};
const readSearch = () => window.location.search;

interface VerseCardStudioProps {
  surahs: SurahSummary[];
  defaultTranslationId: string;
}

/**
 * The verse card page (maintainer's sketch): Image / Animated on top, every
 * design in a grid (3 / 2 / 1 columns) with its own download button, and the
 * options panel beside it on desktop (above it on smaller screens). All in
 * the browser; the page's HTML is the same for everyone (?ref= is read here).
 */
export function VerseCardStudio({ surahs, defaultTranslationId }: VerseCardStudioProps) {
  const text = useUiText();
  const t = text.verseCards;
  const router = useRouter();
  const locale = useCurrentLocale();
  // Phones and tablets: options fold away so the cards are on screen at once (each has its own download).
  const [showOptions, setShowOptions] = useState(false);

  // The address decides the first ayah ("Share as image" links here with ?ref=2:255).
  const search = useSyncExternalStore(subscribeToNothing, readSearch, () => "");
  const fromUrl = useMemo(
    () => parseCardReference(new URLSearchParams(search).get("ref"), (number) => surahs[number - 1]?.ayahCount),
    [search, surahs],
  );
  const [chosen, setChosen] = useState<{ surah: number; ayah: number } | null>(null);
  const reference = chosen ?? fromUrl ?? DEFAULT_REFERENCE;
  const surah = surahs[reference.surah - 1] ?? surahs[0];

  const chooseVerse = useCallback((surahNumber: number, ayah: number) => {
    setChosen({ surah: surahNumber, ayah });
    const url = new URL(window.location.href);
    url.searchParams.set("ref", `${surahNumber}:${ayah}`);
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const preferences = useSyncExternalStore(
    cardPreferencesStore.subscribe,
    cardPreferencesStore.read,
    () => cardPreferencesStore.empty,
  );
  const savePreferences = (changes: Partial<CardPreferences>) =>
    cardPreferencesStore.write({ ...cardPreferencesStore.read(), ...changes });
  const selected = findCardTemplate(preferences.templateId) ?? CARD_TEMPLATES[0];
  const options: CardOptions = preferences.options;

  const cardSurah = useMemo(
    () => ({
      number: surah.number,
      nameTransliterated: surah.nameTransliterated,
      nameArabic: surah.nameArabic,
      ayahCount: surah.ayahCount,
    }),
    [surah],
  );
  const { state, retry } = useCardVerse(cardSurah, reference.ayah, defaultTranslationId);
  const verse = state.status === "ready" ? state.verse : null;
  const hasTranslation = !!verse?.translation;
  const isLong = !!verse && countArabicLetters(verse.arabic) > LONG_AYAH_LETTERS && options.ratio !== "9:16";

  const [exportingId, setExportingId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const previewCardRef = useRef<HTMLDivElement>(null);

  const exportWidth = NOOR_WIDTH * (preferences.quality === "high" ? 2 : 1);
  const exportHeight = Math.round((selected.height(options.ratio) / selected.width) * exportWidth);
  const canShare = typeof navigator !== "undefined" && typeof navigator.canShare === "function";

  const runExport = async (template: CardTemplate, node: HTMLElement | null, preferShare: boolean) => {
    if (!verse) return;
    // The panel's buttons prefer the live selected preview card, else the gallery tile.
    const card =
      node ??
      (template.id === selected.id ? previewCardRef.current : null) ??
      document.querySelector<HTMLElement>(`[data-card-id="${template.id}"]`);
    if (!card) {
      document.querySelector(`[aria-label="${CSS.escape(t.chooseCard(template.name))}"]`)?.scrollIntoView({ block: "center" });
      return;
    }
    setExportingId(template.id);
    setFailed(false);
    try {
      const { blob } = await exportCard(card, preferences.quality);
      const shareText = t.imageAlt(verse.arabic, verse.translation, verse.surahEn, `${verse.surah}:${verse.ayah}`);
      await shareOrDownload(blob, cardFileName(verse.surah, verse.ayah, template.id), shareText, preferShare);
    } catch {
      setFailed(true);
    } finally {
      setExportingId(null);
    }
  };

  const exportActions = (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Button
          variant="gradient"
          className="flex-1"
          disabled={!verse || exportingId !== null}
          onClick={() => runExport(selected, null, false)}
        >
          {exportingId === selected.id ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Download aria-hidden="true" className="size-4" />
          )}
          {exportingId === selected.id ? t.exporting : t.download}
        </Button>
        {canShare && (
          <Button variant="fill" disabled={!verse || exportingId !== null} onClick={() => runExport(selected, null, true)}>
            <Share2 aria-hidden="true" className="size-4" />
            {t.share}
          </Button>
        )}
      </div>
      <p className="text-center text-xs text-muted tabular-nums">{t.exportSize(exportWidth, exportHeight)}</p>
      {failed && (
        <p role="alert" className="text-center text-sm text-bad">
          {t.exportFailed}
        </p>
      )}
      {state.status === "ready" && state.credit && options.showTranslation && (
        <p className="text-center text-xs text-muted">{text.reader.translationCredit(state.credit)}</p>
      )}
    </div>
  );

  const panel = (
    <aside className="flex flex-col gap-6 rounded-3xl bg-surface p-5 desktop:sticky desktop:top-4 desktop:max-h-[calc(100dvh-2rem)] desktop:overflow-y-auto">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-muted">{t.pickVerse}</span>
        <VersePicker surahs={surahs} surah={surah} ayah={reference.ayah} onChange={chooseVerse} />
      </div>

      <button
        type="button"
        aria-expanded={showOptions}
        onClick={() => setShowOptions((open) => !open)}
        className="flex min-h-11 items-center justify-between rounded-2xl bg-surface-2 px-4 font-semibold desktop:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          {t.options}
        </span>
        <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", showOptions && "rotate-180")} />
      </button>

      <div className={cn("flex-col gap-6 desktop:flex", showOptions ? "flex" : "hidden")}>
        <CardControls
          options={options}
          quality={preferences.quality}
          hasTranslation={hasTranslation}
          onOptionsChange={(changes) => savePreferences({ options: { ...options, ...changes } })}
          onQualityChange={(quality: CardQuality) => savePreferences({ quality })}
        />

        {isLong && <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">{t.tooLong}</p>}

        <div className="hidden flex-col gap-2 desktop:flex">
          <p className="truncate text-sm">
            <span className="text-muted">{t.selected}:</span> <span className="font-medium">{selected.name}</span>
          </p>
          {exportActions}
        </div>
      </div>
    </aside>
  );

  return (
    <div className={cn(cardFontVariables, "flex flex-col gap-6")}>
      <SegmentedControl
        label={t.title}
        value="image"
        onChange={(next) => {
          if (next === "animated") router.push(withLocale(locale, routes.verseCardAnimated(reference.surah, reference.ayah)));
        }}
        options={MODES.map((value) => ({ value, label: t.modes[value] }))}
      />

      <div className="grid gap-6 desktop:grid-cols-[minmax(0,1fr)_340px] desktop:items-start">
        <div className="desktop:order-2">{panel}</div>
        <div className="flex min-w-0 flex-col gap-6 desktop:order-1">
          {verse ? (
            <>
              <section className="flex flex-col gap-4 rounded-3xl bg-surface p-5">
                <DraggableCardPreview
                  ref={previewCardRef}
                  template={selected}
                  verse={verse}
                  options={options}
                  onOffsetsChange={(offsets) => savePreferences({ options: { ...options, offsets } })}
                />
                <div className="mx-auto w-full max-w-[440px] border-t border-line pt-4">{exportActions}</div>
              </section>
              <CardGallery
                verse={verse}
                options={{ ...options, offsets: DEFAULT_TEXT_OFFSETS }}
                selectedId={selected.id}
                exportingId={exportingId}
                onSelect={(template) =>
                  savePreferences({
                    templateId: template.id,
                    options: { ...options, offsets: DEFAULT_TEXT_OFFSETS },
                  })
                }
                onDownload={(template, node) => runExport(template, node, false)}
              />
            </>
          ) : state.status === "failed" ? (
            <div role="alert" className="flex flex-col items-start gap-3 rounded-3xl bg-surface p-6 text-sm text-muted">
              <p>{t.loadFailed}</p>
              <Button variant="fill" onClick={retry}>
                {t.retry}
              </Button>
            </div>
          ) : (
            <p role="status" className="animate-pulse rounded-3xl bg-surface p-6 text-sm text-muted">
              {t.loading}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
