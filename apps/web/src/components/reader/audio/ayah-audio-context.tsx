"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { ayahAudioUrl } from "@/config/recitation";

export type AyahAudioStatus = "idle" | "loading" | "playing" | "error";

interface AyahAudioContextValue {
  /** "2:255" of the ayah that is loading, playing or failed; null when idle. */
  activeKey: string | null;
  status: AyahAudioStatus;
  toggle: (surah: number, ayah: number) => void;
}

const AyahAudioContext = createContext<AyahAudioContextValue | null>(null);

/**
 * One shared <audio> element for every ayah: starting one ayah stops the
 * previous one, so two recitations never overlap, and only one file is
 * downloading at a time.
 */
export function AyahAudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [status, setStatus] = useState<AyahAudioStatus>("idle");

  // Created lazily on first use, so pages where nobody presses play never
  // create an audio element or download anything.
  const getAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;

    const audio = new Audio();
    audio.preload = "auto";
    audio.addEventListener("playing", () => setStatus("playing"));
    audio.addEventListener("waiting", () => setStatus("loading"));
    audio.addEventListener("ended", () => {
      setStatus("idle");
      setActiveKey(null);
    });
    audio.addEventListener("error", () => setStatus("error"));
    audioRef.current = audio;
    return audio;
  }, []);

  // Stop playback when the reader leaves the page.
  useEffect(() => () => audioRef.current?.pause(), []);

  const toggle = useCallback(
    (surah: number, ayah: number) => {
      const audio = getAudio();
      const key = `${surah}:${ayah}`;

      if (key === activeKey && (status === "playing" || status === "loading")) {
        audio.pause();
        setStatus("idle");
        setActiveKey(null);
        return;
      }

      audio.src = ayahAudioUrl(surah, ayah);
      setActiveKey(key);
      setStatus("loading");
      // play() rejects if the browser blocks it or the file fails; show that.
      audio.play().catch(() => setStatus("error"));
    },
    [activeKey, getAudio, status],
  );

  const value = useMemo(() => ({ activeKey, status, toggle }), [activeKey, status, toggle]);

  return <AyahAudioContext.Provider value={value}>{children}</AyahAudioContext.Provider>;
}

export function useAyahAudio() {
  const context = useContext(AyahAudioContext);
  if (!context) throw new Error("useAyahAudio must be used inside <AyahAudioProvider>");
  return context;
}
