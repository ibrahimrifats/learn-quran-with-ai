"use client";

import { LoaderCircle, Pause, Play, TriangleAlert } from "lucide-react";

import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

import { useAyahAudio } from "./ayah-audio-context";

const buttonClass =
  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors duration-200 hover:glass-hover";

/** ▶ next to Tafseer: hear this ayah recited. Press again to stop. */
export function AyahPlayButton({ surah, ayah, reference }: { surah: number; ayah: number; reference: string }) {
  const text = useUiText();
  const { activeKey, status, toggle } = useAyahAudio();

  const isActive = activeKey === reference;
  const state = isActive ? status : "idle";
  const isBusy = state === "playing" || state === "loading";

  const Icon =
    state === "loading" ? LoaderCircle : state === "playing" ? Pause : state === "error" ? TriangleAlert : Play;

  return (
    <button
      type="button"
      onClick={() => toggle(surah, ayah)}
      aria-pressed={isBusy}
      aria-label={isBusy ? text.reader.stopAyah(reference) : text.reader.playAyah(reference)}
      title={state === "error" ? text.reader.audioError : undefined}
      className={cn(
        buttonClass,
        isActive ? "text-accent" : "text-muted hover:text-text",
        state === "error" && "text-bad",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-4", state === "loading" && "animate-spin", state === "idle" && "fill-current")}
        strokeWidth={2}
      />
    </button>
  );
}
