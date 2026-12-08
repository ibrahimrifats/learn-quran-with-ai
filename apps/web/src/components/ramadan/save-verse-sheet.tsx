"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useUiText } from "@/i18n/ui-text/client";
import { bookmarkStore, saveBookmarkDetails, type Bookmark } from "@/lib/reader/bookmarks";
import { cn } from "@/lib/utils";

export const ramadanCollection = (year: number) => `ramadan-${year}`;

interface SaveVerseSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  surah: number;
  ayah: number;
  /** "Al-Baqarah 2:183" */
  title: string;
  arabic: string;
  year: number;
}

/**
 * Save an ayah to Ramadan Saved Verses with a note and tags (design: mobile 6).
 * Only the reference is stored; the text is always drawn from the Quran data,
 * so it can never be altered (spec).
 */
export function SaveVerseSheet({ open, onOpenChange, surah, ayah, title, arabic, year }: SaveVerseSheetProps) {
  const t = useUiText().ramadan;
  const existing: Bookmark | undefined = bookmarkStore.read().items.find((item) => item.surah === surah && item.ayah === ayah);
  const [note, setNote] = useState(existing?.note ?? "");
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [newTag, setNewTag] = useState("");
  const allTags = [...new Set([...t.defaultTags, ...tags])];

  const toggle = (tag: string) => setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));
  const addTag = () => {
    const tag = newTag.trim().slice(0, 30);
    if (tag && !tags.includes(tag)) setTags([...tags, tag]);
    setNewTag("");
  };
  const save = () => {
    bookmarkStore.write(saveBookmarkDetails(bookmarkStore.read(), surah, ayah, { collection: ramadanCollection(year), note: note.trim(), tags }, Date.now()));
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={t.cancel}>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 pt-5 pb-6 pe-16">
          <div>
            <SheetTitle className="font-heading text-xl font-semibold">{t.saveVerse}</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted">{title}</SheetDescription>
          </div>
          <p lang="ar" dir="rtl" className="font-quran text-2xl leading-[2.2]">
            {arabic}
          </p>
          <p className="text-sm font-medium text-muted">{t.savedVerses}</p>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-wider text-muted uppercase">{t.note}</span>
            <textarea
              value={note}
              maxLength={2000}
              rows={3}
              dir="auto"
              onChange={(event) => setNote(event.target.value)}
              className="rounded-2xl border border-line bg-surface px-3.5 py-2.5"
            />
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-xs font-semibold tracking-wider text-muted uppercase">{t.tags}</legend>
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={tags.includes(tag)}
                  onClick={() => toggle(tag)}
                  className={cn("h-9 rounded-full border px-3.5 text-sm font-medium", tags.includes(tag) ? "border-accent bg-accent text-white" : "border-line")}
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newTag}
                onChange={(event) => setNewTag(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && addTag()}
                placeholder={t.newTag}
                aria-label={t.newTag}
                maxLength={30}
                className="h-10 flex-1 rounded-xl border border-line bg-surface px-3"
              />
              <Button variant="fill" onClick={addTag}>
                <Plus aria-hidden="true" className="size-4" />
                {t.addTag}
              </Button>
            </div>
          </fieldset>

          <p className="text-xs text-muted">{t.exactText}</p>
          <div className="flex gap-2">
            <Button variant="fill" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button variant="gradient" className="flex-1" onClick={save}>
              {t.saveVerse}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
