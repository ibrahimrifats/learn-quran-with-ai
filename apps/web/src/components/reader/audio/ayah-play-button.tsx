"use client";

import { LoaderCircle, Pause, Play, TriangleAlert } from "lucide-react";

import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

import { useAyahAudio, useAyahPlaybackStatus } from "./ayah-audio-context";

/** "▶ Play" pill under the translation: hear this ayah recited. Press again to stop. */
export function AyahPlayButton({ surah, ayah, reference }: { surah: number; ayah: number; reference: string }) {
  const text = useUiText();
  const { toggle } = useAyahAudio();
  const state = useAyahPlaybackStatus(reference);
  const isActive = state !== "idle";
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
        layoutClasses.reader.ayahAction,
        "px-2.5",
        isActive && "text-accent hover:text-accent",
        state === "error" && "text-bad hover:text-bad",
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
