"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { useUiText } from "@/i18n/ui-text/client";
import { applyTheme, currentTheme } from "@/lib/theme";

/** Re-renders when <html data-theme> changes, so every toggle on the page stays in sync. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/**
 * Day / dark switch. The theme lives on <html data-theme> (an external
 * store), read with useSyncExternalStore. The server snapshot is "light"
 * and the icon is chosen with CSS (`dark:`), so server HTML and the first
 * browser render always match (no hydration mismatch).
 */
export function useIsDarkTheme() {
  return useSyncExternalStore(
    subscribe,
    () => currentTheme() === "dark",
    () => false,
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const text = useUiText();
  const isDark = useIsDarkTheme();

  return (
    <Button
      variant="icon"
      size="icon"
      aria-label={text.theme.dark}
      aria-pressed={isDark}
      onClick={() => applyTheme(isDark ? "light" : "dark")}
      className={className}
    >
      <Moon aria-hidden="true" className="size-[18px] dark:hidden" strokeWidth={2} />
      <Sun aria-hidden="true" className="hidden size-[18px] dark:block" strokeWidth={2} />
    </Button>
  );
}
