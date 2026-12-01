"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

import { useUiText } from "@/i18n/ui-text/client";

export function OfflineBanner({ message }: { message: string }) {
  const text = useUiText();
  const isOffline = useOffline();

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2.5 border-b border-line bg-surface-2 px-4 py-2.5 text-center text-sm leading-snug"
    >
      <WifiOff aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={2} />
      <span>
        <strong>{text.offline.title}</strong> {message}
      </span>
    </div>
  );
}
