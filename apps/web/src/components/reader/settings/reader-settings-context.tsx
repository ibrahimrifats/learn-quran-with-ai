"use client";

import { useCallback, useSyncExternalStore } from "react";

import { DEFAULT_READER_SETTINGS, type ReaderSettings } from "@/lib/reader/reader-settings";
import {
  getReaderSettingsSnapshot,
  saveReaderSettings,
  subscribeReaderSettings,
} from "@/lib/reader/reader-settings-dom";

/**
 * The reader's settings, read from the cookie in the browser.
 *
 * The server always renders the defaults (getServerSnapshot), so its HTML is
 * identical for every reader and cacheable; the real values are already on
 * screen through CSS (applied before paint), and React catches up right
 * after hydration. No provider is needed: the cookie is the single source.
 */
export function useReaderSettings() {
  const settings = useSyncExternalStore(
    subscribeReaderSettings,
    getReaderSettingsSnapshot,
    () => DEFAULT_READER_SETTINGS,
  );

  const update = useCallback((changes: Partial<ReaderSettings>) => {
    saveReaderSettings({ ...getReaderSettingsSnapshot(), ...changes });
  }, []);

  return { settings, update };
}
