"use client";

import type { CSSProperties, ReactNode } from "react";

import { NativeSelect } from "@/components/ui/native-select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import {
  ARABIC_CARD_FONTS,
  CARD_QUALITIES,
  SOCIAL_SIZES,
  TEXT_SCALE,
  TRANSLATION_CARD_FONTS,
  type ArabicCardFont,
  type CardOptions,
  type CardQuality,
  type TranslationCardFont,
} from "@/lib/verse-cards/card-types";
import { cn } from "@/lib/utils";

interface CardControlsProps {
  options: CardOptions;
  quality: CardQuality;
  hasTranslation: boolean;
  onOptionsChange: (changes: Partial<CardOptions>) => void;
  onQualityChange: (quality: CardQuality) => void;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {children}
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-(--color-accent)" />
      <span className="text-[15px]">{label}</span>
    </label>
  );
}

/**
 * The card options (maintainer's sketch): text size, social size, Arabic and
 * translation font, text mode, what to show and quality. Every change redraws
 * all cards at once; nothing is applied to one card only.
 */
export function CardControls({ options, quality, hasTranslation, onOptionsChange, onQualityChange }: CardControlsProps) {
  const t = useUiText().verseCards;
  const percent = Math.round(options.textScale * 100);
  const fill = ((options.textScale - TEXT_SCALE.min) / (TEXT_SCALE.max - TEXT_SCALE.min)) * 100;

  return (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-muted">{t.textSize(percent)}</span>
        <input
          type="range"
          min={TEXT_SCALE.min}
          max={TEXT_SCALE.max}
          step={TEXT_SCALE.step}
          value={options.textScale}
          onChange={(event) => onOptionsChange({ textScale: Number(event.target.value) })}
          style={{ "--range-fill": `${fill}%` } as CSSProperties}
          className="range-thin w-full"
        />
      </label>

      <Field label={t.size}>
        <div role="radiogroup" aria-label={t.size} className="flex flex-col gap-1.5">
          {SOCIAL_SIZES.map((size) => (
            <button
              key={size.id}
              type="button"
              role="radio"
              aria-checked={options.ratio === size.ratio}
              onClick={() => onOptionsChange({ ratio: size.ratio })}
              className={cn(
                "flex min-h-11 items-center justify-between rounded-2xl border px-3.5 text-start text-[15px]",
                options.ratio === size.ratio ? "border-accent bg-surface ring-1 ring-accent" : "border-line bg-surface hover:bg-surface-2",
              )}
            >
              <span>{t.socialSizes[size.id]}</span>
              <span className="text-sm text-muted tabular-nums">{size.ratio}</span>
            </button>
          ))}
        </div>
      </Field>

      <Field label={t.arabicFont}>
        <NativeSelect value={options.arabicFont} onChange={(event) => onOptionsChange({ arabicFont: event.target.value as ArabicCardFont })} aria-label={t.arabicFont}>
          {ARABIC_CARD_FONTS.map((font) => (
            <option key={font} value={font}>
              {t.fontNames[font]}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <Field label={t.translationFont}>
        <NativeSelect
          value={options.translationFont}
          disabled={!options.showTranslation || !hasTranslation}
          onChange={(event) => onOptionsChange({ translationFont: event.target.value as TranslationCardFont })}
          aria-label={t.translationFont}
        >
          {TRANSLATION_CARD_FONTS.map((font) => (
            <option key={font} value={font}>
              {t.fontNames[font]}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <Field label={t.text}>
        <SegmentedControl
          label={t.text}
          stretch
          value={options.showTranslation && hasTranslation ? "translation" : "arabic"}
          onChange={(value) => onOptionsChange({ showTranslation: value === "translation" })}
          options={[
            { value: "arabic", label: t.arabicOnly },
            { value: "translation", label: t.withTranslation, disabled: !hasTranslation },
          ]}
        />
      </Field>

      <Field label={t.show}>
        <div className="grid grid-cols-2 gap-x-4">
          <Check label={t.surahName} checked={options.showSurah} onChange={(showSurah) => onOptionsChange({ showSurah })} />
          <Check label={t.ayahNumber} checked={options.showMarker} onChange={(showMarker) => onOptionsChange({ showMarker })} />
        </div>
      </Field>

      <Field label={t.quality}>
        <SegmentedControl label={t.quality} stretch value={quality} onChange={onQualityChange} options={CARD_QUALITIES.map((value) => ({ value, label: t.qualities[value] }))} />
      </Field>
    </div>
  );
}
