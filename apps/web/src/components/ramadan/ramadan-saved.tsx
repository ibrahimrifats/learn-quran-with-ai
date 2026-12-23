"use client";

import { BookOpen, ImageIcon, Pencil, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { loadPublicJson } from "@/lib/quran-data/public-json";
import { stripFootnoteMarkers, translationCredit } from "@/lib/quran-data/translation-format";
import { localDate } from "@/lib/ramadan/dates";
import { ramadanDay } from "@/lib/ramadan/plan-math";
import type { RamadanPlan } from "@/lib/ramadan/plan-types";
import { bookmarkStore, removeBookmark, type Bookmark } from "@/lib/reader/bookmarks";
import { normalizeSearchText } from "@/lib/surah-filters";
import { cn } from "@/lib/utils";
import type { ArabicSurahFile, TranslationSurahFile } from "@/types/translation";

import type { RamadanSurah } from "./ramadan-app";
import { ramadanCollection, SaveVerseSheet } from "./save-verse-sheet";

interface RamadanSavedProps {
  plan: RamadanPlan;
  surahs: RamadanSurah[];
  translationId: string;
}

type Texts = Map<string, { arabic: string; translation: string; credit: string }>;

/** The Arabic and translation of the saved ayat, from the Quran data (never a stored copy). */
function useVerseTexts(items: Bookmark[], translationId: string): Texts {
  const [texts, setTexts] = useState<Texts>(new Map());
  const surahKey = [...new Set(items.map((item) => item.surah))].sort((a, b) => a - b).join(",");

  useEffect(() => {
    if (!surahKey) return;
    let isCurrent = true;
    Promise.all(
      surahKey.split(",").map(async (surah) => {
        const [arabic, translation] = await Promise.all([
          loadPublicJson<ArabicSurahFile>(`arabic/${surah}.json`),
          loadPublicJson<TranslationSurahFile>(`translations/${translationId}/${surah}.json`).catch(() => null),
        ]);
        return { surah: Number(surah), arabic, translation };
      }),
    )
      .then((files) => {
        if (!isCurrent) return;
        const map: Texts = new Map();
        for (const { surah, arabic, translation } of files) {
          for (const ayah of arabic?.ayat ?? []) {
            const translated = translation?.ayat.find((entry) => entry.ayah === ayah.ayah)?.text ?? "";
            map.set(`${surah}:${ayah.ayah}`, { arabic: ayah.text, translation: stripFootnoteMarkers(translated), credit: translation ? translationCredit(translation) : "" });
          }
        }
        setTexts(map);
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [surahKey, translationId]);

  return texts;
}

/** Ramadan Saved Verses (design: mobile 5): a filtered view of the bookmarks, with search and tags. */
export function RamadanSaved({ plan, surahs, translationId }: RamadanSavedProps) {
  const ui = useUiText();
  const t = ui.ramadan;
  const data = useSyncExternalStore(bookmarkStore.subscribe, bookmarkStore.read, () => bookmarkStore.empty);
  const items = useMemo(() => data.items.filter((item) => item.collection === ramadanCollection(plan.year)), [data, plan.year]);
  const texts = useVerseTexts(items, translationId);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [editing, setEditing] = useState<Bookmark | null>(null);
  const [removed, setRemoved] = useState<Bookmark | null>(null);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) for (const name of item.tags ?? []) counts.set(name, (counts.get(name) ?? 0) + 1);
    return [...counts];
  }, [items]);

  const needle = normalizeSearchText(query);
  const visible = items.filter((item) => {
    if (tag && !item.tags?.includes(tag)) return false;
    if (!needle) return true;
    const surah = surahs[item.surah - 1];
    const haystack = [item.note, ...(item.tags ?? []), surah?.nameTransliterated, texts.get(`${item.surah}:${item.ayah}`)?.translation].join(" ");
    return normalizeSearchText(haystack).includes(needle);
  });

  const remove = (item: Bookmark) => {
    bookmarkStore.write(removeBookmark(bookmarkStore.read(), item.surah, item.ayah));
    setRemoved(item);
  };
  const undo = () => {
    if (!removed) return;
    bookmarkStore.write({ v: 1, items: [removed, ...bookmarkStore.read().items] });
    setRemoved(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-center gap-2 rounded-2xl bg-surface px-3.5 ring-1 ring-line focus-within:ring-accent">
        <Search aria-hidden="true" className="size-4 text-muted" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.searchSaved} aria-label={t.searchSaved} className="h-11 min-w-0 flex-1 bg-transparent outline-none" />
      </label>

      <div className="flex flex-wrap gap-2">
        {[[null, items.length] as const, ...tagCounts].map(([name, count]) => (
          <button
            key={name ?? "all"}
            type="button"
            aria-pressed={tag === name}
            onClick={() => setTag(name)}
            className={cn("h-9 rounded-full border px-3.5 text-sm font-medium", tag === name ? "border-accent bg-accent text-white" : "border-line bg-surface")}
          >
            {name ?? t.all} {count}
          </button>
        ))}
      </div>

      {removed && (
        <div role="status" className="flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-2 text-sm">
          {t.removed}
          <Button variant="tinted" onClick={undo}>
            {t.undo}
          </Button>
        </div>
      )}

      {items.length === 0 && <p className="rounded-3xl bg-surface p-5 text-muted">{t.noSaved}</p>}

      <ul className="flex flex-col gap-3">
        {visible.map((item) => {
          const surah = surahs[item.surah - 1];
          const text = texts.get(`${item.surah}:${item.ayah}`);
          const reference = `${surah?.nameTransliterated} ${item.surah}:${item.ayah}`;
          return (
            <li key={`${item.surah}:${item.ayah}`} className="flex flex-col gap-3 rounded-3xl bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{reference}</span>
                <span className="flex gap-1.5">
                  {item.tags?.map((name) => (
                    <span key={name} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-accent">
                      {name}
                    </span>
                  ))}
                </span>
              </div>
              {text && (
                <>
                  <p lang="ar" dir="rtl" className="font-quran text-2xl leading-[2.2]">
                    {text.arabic}
                  </p>
                  <p dir="auto" className="text-muted">
                    {text.translation}
                  </p>
                  {text.credit && <p className="text-xs text-muted">{ui.reader.translationCredit(text.credit)}</p>}
                </>
              )}
              {item.note && (
                <p dir="auto" className="rounded-2xl bg-surface-2 px-4 py-2.5 text-[15px]">
                  {item.note}
                </p>
              )}
              <p className="text-xs text-muted">{t.fill(t.savedOnDay, { day: Math.max(1, ramadanDay(plan, localDate(item.savedAt))) })}</p>
              <div className="-ms-3 flex flex-wrap gap-1">
                {surah && (
                  <LocaleLink href={`${routes.surah(surah.slug)}#ayah-${item.ayah}`} className={layoutClasses.reader.ayahAction}>
                    <BookOpen aria-hidden="true" className="size-4" />
                    {t.openInReader}
                  </LocaleLink>
                )}
                <LocaleLink href={routes.verseCard(item.surah, item.ayah)} className={layoutClasses.reader.ayahAction}>
                  <ImageIcon aria-hidden="true" className="size-4" />
                  {t.shareAsImage}
                </LocaleLink>
                <button type="button" onClick={() => setEditing(item)} className={layoutClasses.reader.ayahAction}>
                  <Pencil aria-hidden="true" className="size-4" />
                  {t.edit}
                </button>
                <button type="button" onClick={() => remove(item)} className={layoutClasses.reader.ayahAction}>
                  <Trash2 aria-hidden="true" className="size-4" />
                  {t.remove}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {editing && (
        <SaveVerseSheet
          key={`${editing.surah}:${editing.ayah}`}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          surah={editing.surah}
          ayah={editing.ayah}
          title={`${surahs[editing.surah - 1]?.nameTransliterated} ${editing.surah}:${editing.ayah}`}
          arabic={texts.get(`${editing.surah}:${editing.ayah}`)?.arabic ?? ""}
          year={plan.year}
        />
      )}
    </div>
  );
}
