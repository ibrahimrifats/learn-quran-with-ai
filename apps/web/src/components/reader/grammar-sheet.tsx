"use client";

import { useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { AyahNumberMark } from "@/components/quran/ayah-number-mark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useUiText } from "@/i18n/ui-text/client";
import { loadPublicJson } from "@/lib/quran-data/public-json";
import { wordByWordForLocale } from "@/lib/reader/reader-settings";
import { resolveGlossLanguage } from "@/lib/reader/word-data";
import type { Ayah } from "@/types/quran";
import type { WordDataManifest, WordGrammarFile, WordMorphology, WordValuesFile } from "@/types/word";

import { useReaderSettings } from "./settings/reader-settings-context";

interface GrammarSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ayah: Ayah;
  surahNumber: number;
  surahName: string;
}

interface Loaded {
  key: string;
  morphology: (WordMorphology[] | null)[];
  glosses: (string | null)[];
  transliteration: (string | null)[];
}

const ayahOf = <T,>(file: { ayat: { ayah: number; words: T[] }[] } | null, ayah: number): T[] =>
  file?.ayat.find((entry) => entry.ayah === ayah)?.words ?? [];

/**
 * Word by word grammar for one ayah: each word's meaning, transliteration,
 * root, lemma and stem. Data from QUL (morphology) and Quran.com (meanings),
 * loaded when the sheet opens; nothing is guessed: a value the source lacks
 * says so.
 */
export function GrammarSheet({ open, onOpenChange, ayah, surahNumber, surahName }: GrammarSheetProps) {
  const text = useUiText();
  const t = text.grammar;
  const locale = useCurrentLocale();
  const glossChoice = wordByWordForLocale(useReaderSettings().settings, locale);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const key = `${surahNumber}:${ayah.number}/${attempt}`;
  const reference = `${surahNumber}:${ayah.number}`;
  const words = ayah.textArabic.split(/\s+/);

  useEffect(() => {
    if (!open) return;
    let isCurrent = true;
    Promise.all([
      loadPublicJson<WordGrammarFile>(`words/grammar/${surahNumber}.json`),
      loadPublicJson<WordDataManifest>("words/manifest.json").catch(() => null),
      loadPublicJson<WordValuesFile>(`words/transliteration/${surahNumber}.json`).catch(() => null),
    ])
      .then(async ([grammar, manifest, transliteration]) => {
        const language = resolveGlossLanguage(glossChoice, locale, manifest);
        const glosses = await loadPublicJson<WordValuesFile>(`words/gloss/${language}/${surahNumber}.json`).catch(() => null);
        if (!isCurrent) return;
        if (!grammar) return setFailedKey(key);
        setLoaded({
          key,
          morphology: ayahOf(grammar, ayah.number),
          glosses: ayahOf(glosses, ayah.number),
          transliteration: ayahOf(transliteration, ayah.number),
        });
      })
      .catch(() => isCurrent && setFailedKey(key));
    return () => {
      isCurrent = false;
    };
  }, [open, key, surahNumber, ayah.number, glossChoice, locale]);

  const data = loaded?.key === key ? loaded : null;
  const failed = failedKey === key;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={t.close}>
        <div className="border-b border-line px-5 pt-5 pb-4 pe-16">
          <SheetTitle className="font-heading text-xl font-semibold">{t.title}</SheetTitle>
          <SheetDescription className="mt-1 text-sm text-muted">{t.ayahHeading(surahName, reference)}</SheetDescription>
        </div>

        <div className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-5">
          <p lang="ar" dir="rtl" className="mb-5 break-words font-quran text-2xl leading-[2.4] tablet:text-[26px]">
            {ayah.textArabic}
            <AyahNumberMark number={ayah.number} reference={reference} />
          </p>

          {failed && (
            <div role="alert" className="flex flex-col items-start gap-3 text-sm text-muted">
              <p>{t.loadFailed}</p>
              <Button variant="fill" onClick={() => setAttempt((count) => count + 1)}>
                {t.retry}
              </Button>
            </div>
          )}
          {!data && !failed && (
            <p role="status" className="animate-pulse text-sm text-muted">
              {t.loading}
            </p>
          )}

          {data && (
            <ol className="flex flex-col gap-2">
              {words.map((word, index) => {
                const entries = data.morphology[index];
                if (entries === null) return null; // a hizb or sajdah sign, not a word
                const gloss = data.glosses[index];
                const transliteration = data.transliteration[index];
                return (
                  <li key={index} className="min-w-0 overflow-hidden rounded-2xl bg-surface-2 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <span className="min-w-0 flex-1">
                        {gloss && (
                          <span dir="auto" className="block break-words text-sm leading-snug font-medium">
                            {gloss}
                          </span>
                        )}
                        {transliteration && (
                          <span className="block break-words text-xs leading-snug text-muted italic">
                            {transliteration}
                          </span>
                        )}
                      </span>
                      <span lang="ar" dir="rtl" className="max-w-full shrink-0 break-words font-quran text-xl leading-[2]">
                        {word}
                      </span>
                    </div>
                    {(entries ?? [{}]).map((entry, at) => (
                      <dl key={at} className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                        {(["root", "lemma", "stem"] as const).map((field) => (
                          <div key={field} className="min-w-0 rounded-xl bg-surface px-1.5 py-1.5">
                            <dt className="truncate text-[10px] font-semibold tracking-wide text-muted uppercase">{t[field]}</dt>
                            <dd
                              lang={entry[field] ? "ar" : undefined}
                              dir={entry[field] ? "rtl" : undefined}
                              className={
                                entry[field]
                                  ? "mt-0.5 break-words font-quran text-base leading-[2]"
                                  : "mt-0.5 truncate text-[11px] text-muted"
                              }
                            >
                              {entry[field] ?? t.none}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ))}
                  </li>
                );
              })}
            </ol>
          )}

          <p className="mt-6 text-sm text-muted">{t.moreSoon}</p>
          {/* Attribution (INVARIANT 1): the morphology is QUL's work; the meanings Quran.com's. */}
          <p className="mt-3 border-t border-line pt-3 text-xs text-muted">
            <a href="https://qul.tarteel.ai/resources/morphology" target="_blank" rel="noopener noreferrer" className="hover:text-text hover:underline">
              {t.source}
            </a>
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
