"use client";

import { RefreshCw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

interface UpdateToastProps {
  onRefresh: () => void;
  onDismiss: () => void;
}

/**
 * A new version is installed and waiting. Non-modal and fixed to a corner,
 * like the feedback card: it never shifts the page or traps focus, so a
 * reader in the middle of a recitation can simply finish first.
 */
export function UpdateToast({ onRefresh, onDismiss }: UpdateToastProps) {
  const text = useUiText();

  return (
    <div
      role="status"
      className={cn(
        "glass fixed bottom-4 z-50 flex items-center gap-3 rounded-[20px] p-3 ps-4 shadow-elevation tablet:bottom-6",
        layoutClasses.updateToast.card,
      )}
    >
      <p className="min-w-0 flex-1 text-sm">{text.update.ready}</p>
      <Button size="small" onClick={onRefresh}>
        <RefreshCw aria-hidden="true" className="size-4" />
        {text.update.refresh}
      </Button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={text.update.dismiss}
        className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
