"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { ayahAudioSources } from "@/config/recitation";
import { clientServices } from "@/data/client-services";
import type { SurahTimings } from "@/data/ports/recitation-ports";
import { saveLastRead } from "@/hooks/use-on-device-reading";
import { recordAyatSeen } from "@/lib/activity/activity-store";
import { holdUpdates } from "@/lib/pwa/update-guard";
import { recordRamadanAyat } from "@/lib/ramadan/ramadan-tracking";
import { wordIndexAt } from "@/lib/reader/word-at-time";

import { createPlaybackStore, type AyahAudioStatus, type PlaybackStore } from "./playback-store";
import { createRecitingWordStore, type RecitingWordStore } from "./reciting-word-store";
import { createSourceFailover, type SourceFailover } from "./source-failover";

export type { AyahAudioStatus };

/** A primary that hasn't started playing by then is treated as down. */
const SOURCE_START_TIMEOUT_MS = 8000;

interface AyahAudioContextValue {
  toggle: (surah: number, ayah: number) => void;
  playback: PlaybackStore;
  recitingWord: RecitingWordStore;
}

const AyahAudioContext = createContext<AyahAudioContextValue | null>(null);

/**
 * One shared <audio> element for every ayah: starting one ayah stops the
 * previous one, so two recitations never overlap, and only one file is
 * downloading at a time.
 *
 * The context value never changes. What changes (which ayah plays, and the
 * word being recited) lives in two small external stores, and each ayah
 * subscribes to its own slice: playing, stopping and every word change
 * re-render only the ayat involved, never the whole surah.
 *
 * Downloaded audio is served from the device by the service worker, with
 * the same URL, so this file needs no offline logic.
 */
export function AyahAudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const failoverRef = useRef<SourceFailover | null>(null);
  const [playback] = useState(createPlaybackStore);
  const [recitingWord] = useState(createRecitingWordStore);
  const playingRef = useRef<{ key: string; ayah: number; timings: SurahTimings | null } | null>(null);
  const frameRef = useRef<number | null>(null);

  const setStatus = useCallback(
    (status: AyahAudioStatus) => playback.set({ activeKey: playback.get().activeKey, status }),
    [playback],
  );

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
    // An app update waits while a recitation plays (see update-guard.ts).
    let releaseUpdates = () => {};
    audio.addEventListener("playing", () => {
      releaseUpdates = holdUpdates("ayah-audio");
      setStatus("playing");
      followWords();
    });
    audio.addEventListener("waiting", () => setStatus("loading"));
    audio.addEventListener("pause", () => {
      releaseUpdates();
      stopFollowing();
    });
    audio.addEventListener("ended", () => {
      releaseUpdates();
      stopFollowing();
      const finished = playingRef.current;
      if (finished) {
        const [surahNum] = finished.key.split(":").map(Number);
        if (surahNum >= 1 && finished.ayah >= 1) {
          saveLastRead(surahNum, finished.ayah);
          recordAyatSeen(surahNum, [finished.ayah]);
          void recordRamadanAyat(surahNum, [finished.ayah], "listen");
        }
      }
      playback.set({ activeKey: null, status: "idle" });
    });
    // Errors go through the failover: the reader sees "error" only after
    // EveryAyah and our backup copy have both failed.
    failoverRef.current = createSourceFailover(audio, {
      startTimeoutMs: SOURCE_START_TIMEOUT_MS,
      onExhausted: () => {
        stopFollowing();
        setStatus("error");
      },
      onBlocked: () => setStatus("error"),
    });
    audioRef.current = audio;
    return audio;
  }, [followWords, playback, setStatus, stopFollowing]);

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
      const { activeKey, status } = playback.get();

      if (key === activeKey && (status === "playing" || status === "loading")) {
        failoverRef.current?.stop();
        audio.pause();
        playingRef.current = null;
        playback.set({ activeKey: null, status: "idle" });
        return;
      }

      const playing = { key, ayah, timings: null as SurahTimings | null };
      playingRef.current = playing;

      // Highlighting starts as soon as the timings arrive; the audio never waits for them.
      void clientServices.recitationTimings.getSurahTimings(surah).then((timings) => {
        playing.timings = timings;
      });

      playback.set({ activeKey: key, status: "loading" });
      failoverRef.current?.play(ayahAudioSources(surah, ayah));
    },
    [getAudio, playback],
  );

  const value = useMemo(() => ({ toggle, playback, recitingWord }), [toggle, playback, recitingWord]);

  return <AyahAudioContext.Provider value={value}>{children}</AyahAudioContext.Provider>;
}

export function useAyahAudio() {
  const context = useContext(AyahAudioContext);
  if (!context) throw new Error("useAyahAudio must be used inside <AyahAudioProvider>");
  return context;
}

/** This ayah's playback status ("2:255"). Re-renders only when it changes. */
export function useAyahPlaybackStatus(reference: string): AyahAudioStatus {
  const { playback } = useAyahAudio();

  return useSyncExternalStore(
    playback.subscribe,
    () => playback.statusFor(reference),
    () => "idle",
  );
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
