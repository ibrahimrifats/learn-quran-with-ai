"use client";

import type { CSSProperties, ReactNode } from "react";

import { OpenFeedbackButton } from "@/components/feedback/open-feedback-button";
import { NativeSelect } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useUiText } from "@/i18n/ui-text/client";
import { useScreenSize } from "@/hooks/use-screen-size";
import {
  ARABIC_FONTS,
  DEFAULT_FONT_SIZES,
  DEFAULT_READER_SETTINGS,
  FONT_SIZE_LIMITS,
  translationForLocale,
  withLocaleTranslation,
  withLocaleWordByWord,
  wordByWordForLocale,
  type ArabicFont,
} from "@/lib/reader/reader-settings";
import { ARABIC_SCRIPTS, isArabicScript } from "@/lib/reader/arabic-script";

import { useCurrentLocale } from "@/components/navigation/locale-link";

import { useWordGlossLanguages } from "../hooks/use-word-data";
import { useReaderSettings } from "./reader-settings-context";
import { TranslationPicker } from "./translation-picker";
import { useTranslationOptions } from "./use-translation-options";

// "Reset" restores how text looks but keeps the chosen translation,
// script and word-meaning language: leaving translationId out also avoids a needless server re-render.
/* eslint-disable @typescript-eslint/no-unused-vars -- picked out on purpose, see above */
const {
  translationId: _keptTranslation,
  translationByLanguage: _keptTranslations,
  arabicScript: _keptScript,
  wordByWordLanguage: _keptWordLanguage,
  wordByWordByLanguage: _keptWordLanguages,
  ...VISUAL_DEFAULTS
} = DEFAULT_READER_SETTINGS;
/* eslint-enable @typescript-eslint/no-unused-vars */

/** "bn" → "বাংলা" in the visitor's language; the code itself if the browser can't name it. */
function languageName(code: string, locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-line px-5 py-4 last:border-b-0">
      <h3 className="mb-3 text-sm font-semibold tracking-[0.04em] text-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange?: (value: boolean) => void;
  hint?: string;
}) {
  const isDisabled = !onChange;

  return (
    <label
      className={
        isDisabled ? "flex min-h-11 items-center gap-3 opacity-50" : "flex min-h-11 cursor-pointer items-center gap-3"
      }
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={isDisabled}
        onChange={(event) => onChange?.(event.target.checked)}
        className="size-5 accent-(--color-accent)"
      />
      <span className="text-[15px]">
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

function ComingSoonRow({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between opacity-50">
      <span className="text-[15px]">{label}</span>
      <span className="text-xs text-muted">{hint}</span>
    </div>
  );
}

function SizeSlider({
  label,
  value,
  limits,
  onChange,
}: {
  label: string;
  value: number;
  limits: { min: number; max: number };
  onChange: (value: number) => void;
}) {
  return (
    <label className="mt-3 block">
      <span className="text-[15px]">{label}</span>
      <input
        type="range"
        min={limits.min}
        max={limits.max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--range-fill": `${((value - limits.min) / (limits.max - limits.min)) * 100}%` } as CSSProperties}
        className="range-thin mt-2 w-full"
      />
    </label>
  );
}

/**
 * Reader settings. Available today: what to show, translation, Arabic font
 * and sizes. Word-by-word, tajweed and tafseer choices are shown as "Coming
 * soon" so the layout is final; they turn on when their data exists.
 */
export function SettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const text = useUiText();
  const { settings, update } = useReaderSettings();
  const translationOptions = useTranslationOptions(open);
  const locale = useCurrentLocale();
  const glossLanguages = useWordGlossLanguages(open && settings.showWordByWord);
  const t = text.settings;

  // Not chosen yet: show the size this screen really uses, not one fixed number.
  const screenDefaults = DEFAULT_FONT_SIZES[useScreenSize()];
  const arabicSize = settings.arabicFontSize ?? screenDefaults.arabic;
  const translationSize = settings.translationFontSize ?? screenDefaults.translation;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={t.close} aria-describedby={undefined}>
        <div className="border-b border-line px-5 pt-5 pb-4 pe-16">
          <SheetTitle className="font-heading text-xl font-semibold">{t.title}</SheetTitle>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          <Section title={t.content}>
            <div className="grid grid-cols-2 gap-x-4">
              <Toggle
                label={t.arabic}
                checked={settings.showArabic}
                onChange={(value) => update({ showArabic: value })}
              />
              <Toggle
                label={t.translation}
                checked={settings.showTranslation}
                onChange={(value) => update({ showTranslation: value })}
              />
              <Toggle
                label={t.transliteration}
                checked={settings.showTransliteration}
                onChange={(value) => update({ showTransliteration: value })}
              />
              <Toggle
                label={t.wordByWord}
                checked={settings.showWordByWord}
                onChange={(value) => update({ showWordByWord: value })}
              />
              <Toggle label={t.tajweed} checked={false} hint={t.comingSoon} />
            </div>
          </Section>

          <Section title={t.translations}>
            <TranslationPicker
              options={translationOptions}
              value={translationForLocale(settings, locale)}
              onChange={(translationId) => update(withLocaleTranslation(settings, locale, translationId))}
            />

            {/* Attribution: the translations are QuranEnc's work (INVARIANTS.md #1). */}
            <a
              href="https://quranenc.com"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-xs text-muted hover:text-text hover:underline"
            >
              {t.translationSource}
            </a>

            <div className="mt-2">
              <ComingSoonRow label={t.tafsirs} hint={t.comingSoon} />
            </div>

            {settings.showWordByWord && (
              <label className="mt-2 block">
                <span className="text-[15px]">{t.wordByWordLanguage}</span>
                <NativeSelect
                  value={wordByWordForLocale(settings, locale) ?? ""}
                  onChange={(event) => update(withLocaleWordByWord(settings, locale, event.target.value || null))}
                  className="mt-2"
                >
                  <option value="">{t.wordByWordDefault}</option>
                  {glossLanguages.map((code) => (
                    <option key={code} value={code}>
                      {languageName(code, locale)}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            )}

            {(settings.showWordByWord || settings.showTransliteration) && (
              // Attribution: the word data is Quran.com's work (INVARIANT 1).
              <a
                href="https://quran.com"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs text-muted hover:text-text hover:underline"
              >
                {t.wordByWordSource}
              </a>
            )}
          </Section>

          <Section title={t.font}>
            <label className="block">
              <span className="text-[15px]">{t.arabicScript}</span>
              <NativeSelect
                value={settings.arabicScript ?? ""}
                onChange={(event) => update({ arabicScript: isArabicScript(event.target.value) ? event.target.value : null })}
                className="mt-2"
              >
                <option value="">{t.translationDefault}</option>
                {ARABIC_SCRIPTS.map((script) => (
                  <option key={script} value={script}>
                    {t.scriptNames[script]}
                  </option>
                ))}
              </NativeSelect>
            </label>

            {/* IndoPak has its own font; the choice below is for the Uthmani script. */}
            <label className="mt-4 block">
              <span className="text-[15px]">{t.arabicFont}</span>
              <NativeSelect
                value={settings.arabicFont}
                onChange={(event) => update({ arabicFont: event.target.value as ArabicFont })}
                className="mt-2"
              >
                {ARABIC_FONTS.map((font) => (
                  <option key={font} value={font}>
                    {t.fontNames[font]}
                  </option>
                ))}
              </NativeSelect>
            </label>

            <SizeSlider
              label={t.arabicFontSize(arabicSize)}
              value={arabicSize}
              limits={FONT_SIZE_LIMITS.arabic}
              onChange={(value) => update({ arabicFontSize: value })}
            />
            <SizeSlider
              label={t.translationFontSize(translationSize)}
              value={translationSize}
              limits={FONT_SIZE_LIMITS.translation}
              onChange={(value) => update({ translationFontSize: value })}
            />

            <button
              type="button"
              onClick={() => update(VISUAL_DEFAULTS)}
              className="mt-4 text-sm font-medium text-accent hover:underline"
            >
              {t.reset}
            </button>
          </Section>

          <Section title={text.feedback.open}>
            <OpenFeedbackButton showIcon className="text-sm font-medium text-text hover:text-accent" />
            <p className="mt-1 text-sm text-muted">{text.feedback.settingsHint}</p>
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
