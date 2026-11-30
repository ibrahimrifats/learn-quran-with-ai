"use client";

import { createContext, useContext, useMemo, useState } from "react";

interface SurahSearchContextValue {
  query: string;
  setQuery: (query: string) => void;
}

const SurahSearchContext = createContext<SurahSearchContextValue | null>(null);

export function SurahSearchProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");

  const value = useMemo(() => ({ query, setQuery }), [query]);

  return <SurahSearchContext.Provider value={value}>{children}</SurahSearchContext.Provider>;
}

export function useSurahSearch() {
  const context = useContext(SurahSearchContext);

  if (!context) {
    throw new Error("useSurahSearch must be used inside <SurahSearchProvider>");
  }

  return context;
}
