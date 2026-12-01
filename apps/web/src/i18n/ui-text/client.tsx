"use client";

import { createContext, useContext, useMemo } from "react";

import { buildUiText, type Messages, type UiText } from "./build-ui-text";

const UiTextContext = createContext<UiText | null>(null);

interface UiTextProviderProps {
  locale: string;
  /** One language's plain JSON, chosen on the server by the root layout. */
  messages: Messages;
  children: React.ReactNode;
}

/**
 * Gives Client Components the current language's text. The layout passes
 * only this language's messages, so the browser never downloads the other
 * 55 languages.
 */
export function UiTextProvider({ locale, messages, children }: UiTextProviderProps) {
  const text = useMemo(() => buildUiText(messages, locale), [messages, locale]);
  return <UiTextContext.Provider value={text}>{children}</UiTextContext.Provider>;
}

/** Interface text for Client Components: `const text = useUiText();` */
export function useUiText(): UiText {
  const text = useContext(UiTextContext);
  if (!text) throw new Error("useUiText must be used inside <UiTextProvider>");
  return text;
}
