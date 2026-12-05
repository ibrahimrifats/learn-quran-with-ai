"use client";

import { Dialog } from "radix-ui";

import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** A few plain lines on what the reader gives up, so the choice is informed. */
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Destructive actions (delete) show the confirm button in red. */
  isDestructive?: boolean;
  onConfirm: () => void;
}

/**
 * A centred "Are you sure?" dialog (Radix Dialog: focus trap, Esc to
 * cancel, labelled for screen readers). Cancel is the first button, so an
 * accidental Enter never deletes anything.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  cancelLabel,
  isDestructive = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* No backdrop blur: re-blurring a long surah page under the dialog
            made every frame slow on phones (the download prompt opens on load). */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto",
            "rounded-[28px] border border-line bg-surface px-6 pt-7 pb-5 text-text shadow-elevation outline-none",
            layoutClasses.popover.confirmDialog,
          )}
        >
          <Dialog.Title className="font-heading text-xl leading-tight font-bold">{title}</Dialog.Title>
          <Dialog.Description className="mt-2.5 text-[15px] leading-relaxed text-muted">{body}</Dialog.Description>

          <div className="mt-6 flex flex-col-reverse gap-2.5 tablet:flex-row tablet:justify-end">
            <Dialog.Close asChild>
              <Button variant="fill" autoFocus>
                {cancelLabel}
              </Button>
            </Dialog.Close>
            <Button
              variant={isDestructive ? "fill" : "gradient"}
              className={cn(isDestructive && "text-bad")}
              onClick={() => {
                onOpenChange(false);
                onConfirm();
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
