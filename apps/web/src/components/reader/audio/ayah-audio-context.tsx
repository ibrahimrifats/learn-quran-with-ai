"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { ayahAudioUrl } from "@/config/recitation";
import { clientServices } from "@/data/client-services";
import type { SurahTimings } from "@/data/ports/recitation-ports";
import { wordIndexAt } from "@/lib/reader/word-at-time";

import { createRecitingWordStore, type RecitingWordStore } from "./reciting-word-store";

export type AyahAudioStatus = "idle" | "loading" | "playing" | "error";

interface AyahAudioContextValue {
  /** "2:255" of the ayah that is loading, playing or failed; null when idle. */
  activeKey: string | null;
  status: AyahAudioStatus;
  toggle: (surah: number, ayah: number) => void;
  recitingWord: RecitingWordStore;
}

const AyahAudioContext = createContext<AyahAudioContextValue | null>(null);

/**
 * One shared <audio> element for every ayah: starting one ayah stops the
 * previous one, so two recitations never overlap, and only one file is
 * downloading at a time.
 *
 * While it plays, an animation-frame loop maps the playback time to a word
 * (word timings, loaded on the first play of a surah) and publishes it to a
 * small store. Each ayah subscribes to its own word, so only the ayah being
 * recited re-renders, and only when the word changes (about 2–3 times a
 * second), not on every frame.
 */
export function AyahAudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [status, setStatus] = useState<AyahAudioStatus>("idle");

  const [recitingWord] = useState(createRecitingWordStore);
  const playingRef = useRef<{ key: string; ayah: number; timings: SurahTimings | null } | null>(null);
  const frameRef = useRef<number | null>(null);

  const stopFollowing = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    recitingWord.set(null);
  }, [recitingWord]);

  const followWords = useCallback(() => {
    if (frameRef.current !== null) return;

    const tick = () => {
      const audio = audioRef.current;
      const playing = playingRef.current;
      const words = playing?.timings?.get(playing.ayah);

      if (audio && playing && words) {
        const index = wordIndexAt(words, audio.currentTime * 1000);
        recitingWord.set(index === null ? null : { key: playing.key, wordIndex: index });
      }

      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
  }, [recitingWord]);

  // Created lazily on first use, so pages where nobody presses play never
  // create an audio element or download anything.
  const getAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;

    const audio = new Audio();
    audio.preload = "auto";
    audio.addEventListener("playing", () => {
      setStatus("playing");
      followWords();
    });
    audio.addEventListener("waiting", () => setStatus("loading"));
    audio.addEventListener("pause", stopFollowing);
    audio.addEventListener("ended", () => {
      stopFollowing();
      setStatus("idle");
      setActiveKey(null);
    });
    audio.addEventListener("error", () => {
      stopFollowing();
      setStatus("error");
    });
    audioRef.current = audio;
    return audio;
  }, [followWords, stopFollowing]);

  // Stop playback when the reader leaves the page.
  useEffect(
    () => () => {
      audioRef.current?.pause();
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  const toggle = useCallback(
    (surah: number, ayah: number) => {
      const audio = getAudio();
      const key = `${surah}:${ayah}`;

      if (key === activeKey && (status === "playing" || status === "loading")) {
        audio.pause();
        playingRef.current = null;
        setStatus("idle");
        setActiveKey(null);
        return;
      }

      const playing = { key, ayah, timings: null as SurahTimings | null };
      playingRef.current = playing;

      // Highlighting starts as soon as the timings arrive; the audio never waits for them.
      void clientServices.recitationTimings.getSurahTimings(surah).then((timings) => {
        playing.timings = timings;
      });

      audio.src = ayahAudioUrl(surah, ayah);
      setActiveKey(key);
      setStatus("loading");
      // play() rejects if the browser blocks it or the file fails; show that.
      audio.play().catch(() => setStatus("error"));
    },
    [activeKey, getAudio, status],
  );

  const value = useMemo(() => ({ activeKey, status, toggle, recitingWord }), [activeKey, status, toggle, recitingWord]);

  return <AyahAudioContext.Provider value={value}>{children}</AyahAudioContext.Provider>;
}

export function useAyahAudio() {
  const context = useContext(AyahAudioContext);
  if (!context) throw new Error("useAyahAudio must be used inside <AyahAudioProvider>");
  return context;
}

/** The index of the word being recited in this ayah ("2:255"), or null. Re-renders only when it changes. */
export function useRecitingWordIndex(reference: string) {
  const { recitingWord } = useAyahAudio();

  return useSyncExternalStore(
    recitingWord.subscribe,
    () => recitingWord.indexFor(reference),
    () => null,
  );
}
