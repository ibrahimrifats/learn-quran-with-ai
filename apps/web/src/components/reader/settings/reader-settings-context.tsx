"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";

import { serializeReaderSettings, type ReaderSettings } from "@/lib/reader/reader-settings";
import type { TranslationOption } from "@/lib/reader/translation-options";

interface ReaderSettingsContextValue {
  settings: ReaderSettings;
  translationOptions: TranslationOption[];
  update: (changes: Partial<ReaderSettings>) => void;
  /** True while the server re-renders with a newly chosen translation. */
  isApplying: boolean;
}

const ReaderSettingsContext = createContext<ReaderSettingsContextValue | null>(null);

interface ReaderSettingsProviderProps {
  initialSettings: ReaderSettings;
  translationOptions: TranslationOption[];
  children: React.ReactNode;
}

/**
 * Holds the reader's display settings. Visual changes (sizes, font, what to
 * show) apply instantly in the browser. A new translation needs new text, so
 * it saves the cookie and asks the server to re-render (router.refresh),
 * keeping the page's scroll position and state.
 */
export function ReaderSettingsProvider({ initialSettings, translationOptions, children }: ReaderSettingsProviderProps) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [isApplying, startTransition] = useTransition();

  const update = useCallback(
    (changes: Partial<ReaderSettings>) => {
      setSettings((current) => {
        const next = { ...current, ...changes };
        document.cookie = serializeReaderSettings(next);
        return next;
      });

      if ("translationId" in changes) startTransition(() => router.refresh());
    },
    [router],
  );

  const value = useMemo(
    () => ({ settings, translationOptions, update, isApplying }),
    [settings, translationOptions, update, isApplying],
  );

  return <ReaderSettingsContext.Provider value={value}>{children}</ReaderSettingsContext.Provider>;
}

export function useReaderSettings() {
  const context = useContext(ReaderSettingsContext);
  if (!context) throw new Error("useReaderSettings must be used inside <ReaderSettingsProvider>");
  return context;
}
