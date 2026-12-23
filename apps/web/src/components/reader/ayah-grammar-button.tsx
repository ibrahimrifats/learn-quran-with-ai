"use client";

import { Languages, Lightbulb } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import type { Ayah } from "@/types/quran";

// Its own chunk, fetched on the first tap: most readers never open it.
const GrammarSheet = dynamic(() => import("./grammar-sheet").then((module) => module.GrammarSheet), { ssr: false });
const TadabburSheet = dynamic(() => import("./tadabbur-sheet").then((module) => module.TadabburSheet), { ssr: false });

interface AyahGrammarButtonProps {
  ayah: Ayah;
  surahNumber: number;
  surahName: string;
}

/** Opens the ayah's word by word grammar (grammar-sheet.tsx). */
export function AyahGrammarButton({ ayah, surahNumber, surahName }: AyahGrammarButtonProps) {
  const text = useUiText();
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const reference = `${surahNumber}:${ayah.number}`;

  return (
    <>
      <button
        type="button"
        aria-label={text.reader.grammarLabel(reference)}
        onClick={() => {
          setHasOpened(true);
          setIsOpen(true);
        }}
        className={layoutClasses.reader.ayahAction}
      >
        <Languages aria-hidden="true" className="size-4" strokeWidth={2} />
        <span aria-hidden="true">{text.reader.grammar}</span>
      </button>
      {hasOpened && <GrammarSheet open={isOpen} onOpenChange={setIsOpen} ayah={ayah} surahNumber={surahNumber} surahName={surahName} />}
    </>
  );
}

/** Opens the ayah's Tadabbur sheet (tadabbur-sheet.tsx): "coming soon" until verified introductions exist. */
interface AyahTadabburButtonProps extends AyahGrammarButtonProps {
  translationId: string;
  translationSource: string;
}

export function AyahTadabburButton({ ayah, surahNumber, surahName, translationId, translationSource }: AyahTadabburButtonProps) {
  const text = useUiText();
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const reference = `${surahNumber}:${ayah.number}`;

  return (
    <>
      <button
        type="button"
        aria-label={text.reader.tadabburLabel(reference)}
        onClick={() => {
          setHasOpened(true);
          setIsOpen(true);
        }}
        className={layoutClasses.reader.ayahAction}
      >
        <Lightbulb aria-hidden="true" className="size-4" strokeWidth={2} />
        <span aria-hidden="true">{text.reader.tadabbur}</span>
      </button>
      {hasOpened && (
        <TadabburSheet
          open={isOpen}
          onOpenChange={setIsOpen}
          ayah={ayah}
          source={{ translationId, translationSource }}
          surahNumber={surahNumber}
          surahName={surahName}
        />
      )}
    </>
  );
}
