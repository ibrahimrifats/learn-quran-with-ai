"use client";

import { Bookmark, X } from "lucide-react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { ListGroup } from "@/components/ui/list-group";
import { routes } from "@/config/site-navigation";
import { useBookmarks } from "@/hooks/use-on-device-reading";
import { useUiText } from "@/i18n/ui-text/client";
import type { SurahSummary } from "@/types/quran";

export type SavedSurah = Pick<SurahSummary, "number" | "slug" | "nameTransliterated" | "nameArabic">;

/**
 * The ayat saved on this device, newest first. Bookmarks live in
 * localStorage, so the server renders the empty state and the list appears
 * after hydration: the page HTML stays the same for everyone (cacheable).
 */
export function SavedList({ surahs }: { surahs: SavedSurah[] }) {
  const text = useUiText();
  const { items, toggle } = useBookmarks();
  // O(1) lookups instead of a find() per row.
  const byNumber = new Map(surahs.map((surah) => [surah.number, surah]));

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface px-6 py-12 text-center">
        <Bookmark aria-hidden="true" className="size-8 text-accent" />
        <p className="text-[17px] font-semibold">{text.saved.emptyTitle}</p>
        <p className="text-[15px] text-muted">{text.saved.emptyBody}</p>
      </div>
    );
  }

  return (
    <ListGroup title={text.saved.count(items.length)}>
      {items.map((item) => {
        const surah = byNumber.get(item.surah);
        if (!surah) return null;
        const reference = `${item.surah}:${item.ayah}`;

        return (
          <li key={reference} className="flex items-center">
            <LocaleLink
              href={`${routes.surah(surah.slug)}#ayah-${item.ayah}`}
              className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-text no-underline hover:bg-surface-2"
            >
              <span className="grid h-7 min-w-11 shrink-0 place-items-center rounded-full bg-surface-2 px-2 text-sm font-medium text-muted tabular-nums">
                {reference}
              </span>
              <span className="min-w-0 flex-1 truncate text-[16px]">{text.home.position(surah.nameTransliterated, item.ayah)}</span>
              <span lang="ar" dir="rtl" className="shrink-0 font-quran text-lg text-muted">
                {surah.nameArabic}
              </span>
            </LocaleLink>

            <button
              type="button"
              aria-label={text.saved.remove(reference)}
              onClick={() => toggle(item.surah, item.ayah)}
              className="grid size-11 shrink-0 place-items-center text-muted hover:text-bad"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </li>
        );
      })}
    </ListGroup>
  );
}
