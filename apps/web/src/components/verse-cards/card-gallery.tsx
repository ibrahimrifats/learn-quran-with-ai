"use client";

import { Check, Download, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import type { CardOptions, CardVerse } from "@/lib/verse-cards/card-types";
import { cn } from "@/lib/utils";

import { CARD_GROUPS, CARD_TEMPLATES, type CardGroup, type CardTemplate } from "./card-registry";
import { FittedCardFrame } from "./fitted-card-frame";

/**
 * Draws a card only once it is near the screen: 70 cards at once would
 * download every paper texture and lay out every design for nothing.
 */
function useNearScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || isNear) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setIsNear(true), { rootMargin: "600px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [isNear]);

  return { ref, isNear };
}

interface TileProps {
  template: CardTemplate;
  verse: CardVerse;
  options: CardOptions;
  isSelected: boolean;
  isExporting: boolean;
  onSelect: (template: CardTemplate, node: HTMLDivElement | null) => void;
  onDownload: (template: CardTemplate, node: HTMLDivElement) => void;
}

function CardTile({ template, verse, options, isSelected, isExporting, onSelect, onDownload }: TileProps) {
  const t = useUiText().verseCards;
  const { ref, isNear } = useNearScreen();
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={ref} className="flex flex-col gap-2">
      <div className={cn("relative overflow-hidden rounded-2xl ring-2 ring-transparent transition-shadow", isSelected && "ring-accent")}>
        <button
          type="button"
          aria-pressed={isSelected}
          aria-label={t.chooseCard(template.name)}
          onClick={() => onSelect(template, cardRef.current)}
          className="block w-full bg-surface-2"
          style={{ aspectRatio: `${template.width} / ${template.height(options.ratio)}` }}
        >
          {isNear && <FittedCardFrame ref={cardRef} template={template} verse={verse} options={options} />}
        </button>
        {isSelected && (
          <span className="absolute start-3 top-3 grid size-7 place-items-center rounded-full bg-accent text-on-accent shadow">
            <Check aria-hidden="true" className="size-4" strokeWidth={2.5} />
          </span>
        )}
        <button
          type="button"
          aria-label={t.downloadCard(template.name)}
          disabled={!isNear || isExporting}
          onClick={() => cardRef.current && onDownload(template, cardRef.current)}
          className="absolute end-3 bottom-3 grid size-11 place-items-center rounded-full bg-surface/90 text-text shadow-lg backdrop-blur transition-colors hover:bg-surface disabled:opacity-60"
        >
          {isExporting ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : <Download aria-hidden="true" className="size-5" />}
        </button>
      </div>
      <p className="truncate text-sm font-medium">{template.name}</p>
    </div>
  );
}

interface CardGalleryProps {
  verse: CardVerse;
  options: CardOptions;
  selectedId: string;
  exportingId: string | null;
  onSelect: (template: CardTemplate, node: HTMLDivElement | null) => void;
  onDownload: (template: CardTemplate, node: HTMLDivElement) => void;
}

/**
 * Every design, drawn large with the chosen ayah and options: what you see is
 * what downloads. 1 column on phones, 2 on tablets, 3 on desktops (sketch).
 */
export function CardGallery({ verse, options, selectedId, exportingId, onSelect, onDownload }: CardGalleryProps) {
  const t = useUiText().verseCards;
  const [group, setGroup] = useState<CardGroup | "all">("all");
  const templates = group === "all" ? CARD_TEMPLATES : CARD_TEMPLATES.filter((template) => template.group === group);

  return (
    <section aria-labelledby="all-cards" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="all-cards" className="font-heading text-xl font-semibold">
          {t.allCards}
        </h2>
        <span className="text-sm text-muted">{t.cardCount(templates.length)}</span>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-1">
        <SegmentedControl label={t.allCards} value={group} onChange={setGroup} options={(["all", ...CARD_GROUPS] as const).map((value) => ({ value, label: t.groups[value] }))} />
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-6 tablet:grid-cols-2 desktop:grid-cols-3">
        {templates.map((template) => (
          <CardTile
            key={template.id}
            template={template}
            verse={verse}
            options={options}
            isSelected={template.id === selectedId}
            isExporting={exportingId === template.id}
            onSelect={onSelect}
            onDownload={onDownload}
          />
        ))}
      </div>
    </section>
  );
}
