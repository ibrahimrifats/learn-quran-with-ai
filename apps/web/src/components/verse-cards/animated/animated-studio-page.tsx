"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

import { parseCardReference } from "@/lib/verse-cards/card-reference";
import { cardPreferencesStore, type CardPreferences } from "@/lib/verse-cards/card-preferences";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

import { cardFontVariables } from "../card-fonts";
import { AnimatedVerseStudio } from "./animated-verse-studio";

const DEFAULT_REFERENCE = { surah: 94, ayah: 5 };
const subscribeToNothing = () => () => {};
const readSearch = () => window.location.search;

interface AnimatedStudioPageProps {
  surahs: SurahSummary[];
  defaultTranslationId: string;
}

export function AnimatedStudioPage({ surahs, defaultTranslationId }: AnimatedStudioPageProps) {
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

  return (
    <main className={cn(cardFontVariables, "min-h-dvh w-full")}>
      <AnimatedVerseStudio
        surahs={surahs}
        surah={surah}
        initialAyah={reference.ayah}
        defaultTranslationId={defaultTranslationId}
        options={preferences.options}
        onChooseVerse={chooseVerse}
        onOptionsChange={(changes) => savePreferences({ options: { ...preferences.options, ...changes } })}
      />
    </main>
  );
}
