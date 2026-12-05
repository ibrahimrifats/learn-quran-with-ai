"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;

interface SheetContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  closeLabel: string;
}

export function SheetContent({ className, children, closeLabel, ...props }: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          "fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]",
          "sheet-motion data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out",
        )}
      />

      <DialogPrimitive.Content
        className={cn(
          "sheet-motion fixed z-50 flex flex-col bg-surface text-text shadow-elevation outline-none",
          "data-[state=open]:animate-sheet-up data-[state=closed]:animate-sheet-down",
          "desktop:data-[state=open]:animate-panel-in desktop:data-[state=closed]:animate-panel-out",
          "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-3xl border-t border-line-2 pb-[env(safe-area-inset-bottom)]",
          "desktop:inset-y-0 desktop:right-0 desktop:left-auto desktop:max-h-none desktop:w-[520px] desktop:rounded-none desktop:rounded-l-3xl desktop:border-t-0 desktop:border-l",
          className,
        )}
        {...props}
      >
        {children}

        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-xl text-text hover:bg-surface-2"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={2} />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
