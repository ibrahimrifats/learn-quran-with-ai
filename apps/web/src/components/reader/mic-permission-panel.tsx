import { Mic, MicOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useUiText } from "@/i18n/ui-text/client";
import type { PermissionDialog } from "@/lib/reader/reader-types";
import { cn } from "@/lib/utils";

interface MicPermissionPanelProps {
  dialog: Exclude<PermissionDialog, null>;
  onAllow: () => void;
  onDismiss: () => void;
}

export function MicPermissionPanel({ dialog, onAllow, onDismiss }: MicPermissionPanelProps) {
  const text = useUiText();
  const isDenied = dialog === "denied";

  return (
    <div
      role="dialog"
      aria-label={isDenied ? text.mic.deniedDialogLabel : text.mic.askDialogLabel}
      className="absolute inset-x-0 bottom-[calc(100%+12px)] z-10 rounded-[20px] border border-line-2 bg-surface p-5 shadow-elevation desktop:top-[calc(100%+12px)] desktop:bottom-auto"
    >
      <div
        className={cn(
          "grid size-12 place-items-center rounded-[14px] bg-tint",
          isDenied ? "text-bad" : "text-accent",
        )}
      >
        {isDenied ? (
          <MicOff aria-hidden="true" className="size-[26px]" strokeWidth={2} />
        ) : (
          <Mic aria-hidden="true" className="size-[26px]" strokeWidth={2} />
        )}
      </div>

      <h3 className="mt-3 mb-1.5 font-heading text-[17px] font-semibold">
        {isDenied ? text.mic.deniedTitle : text.mic.askTitle}
      </h3>

      <p className="text-sm leading-[1.55] text-muted">
        {isDenied ? text.mic.deniedBody : text.mic.askBody}
      </p>

      {isDenied && (
        <ol className="mt-3 list-decimal ps-5 text-sm leading-[1.7]">
          {text.mic.deniedSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="compact" onClick={onDismiss}>
          {isDenied ? text.mic.deniedClose : text.mic.askDismiss}
        </Button>

        <Button variant="gradient" size="compact" onClick={onAllow}>
          {isDenied ? text.mic.deniedRetry : text.mic.askAllow}
        </Button>
      </div>
    </div>
  );
}
