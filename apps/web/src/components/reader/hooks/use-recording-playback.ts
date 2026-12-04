"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { PlaybackSegment } from "@/lib/reader/take-clips";

export type PlaybackTarget = "full" | number;

/**
 * MediaRecorder's WebM files have no duration in their header, so Chrome
 * reports Infinity and refuses to seek. Asking for a far-off time makes it
 * scan the file once and learn the real duration; seeking works after that.
 */
function whenSeekable(audio: HTMLAudioElement) {
  return new Promise<void>((resolve) => {
    const ready = () => {
      if (Number.isFinite(audio.duration)) return resolve();

      const onDurationChange = () => {
        if (!Number.isFinite(audio.duration)) return;
        audio.removeEventListener("durationchange", onDurationChange);
        resolve();
      };

      audio.addEventListener("durationchange", onDurationChange);
      audio.currentTime = 1e101;
    };

    if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) ready();
    else audio.addEventListener("loadedmetadata", ready, { once: true });
  });
}

/**
 * Plays the learner's own recording: the whole take, or one ayah's clip.
 * One <audio> element, created on first use. `positionSeconds` counts from
 * the start of the chosen target across all its segments.
 */
export function useRecordingPlayback(getSegments: (target: PlaybackTarget) => PlaybackSegment[]) {
  const [target, setTarget] = useState<PlaybackTarget | null>(null);
  const [positionSeconds, setPositionSeconds] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  /** Bumped by every toggle and stop, so a slow load never resumes an old target. */
  const runRef = useRef(0);

  const stop = useCallback(() => {
    runRef.current += 1;
    audioRef.current?.pause();
    setTarget(null);
    setPositionSeconds(0);
  }, []);

  useEffect(
    () => () => {
      runRef.current += 1;
      audioRef.current?.pause();
      audioRef.current?.removeAttribute("src");
    },
    [],
  );

  const playSegments = useCallback(
    async (segments: PlaybackSegment[], run: number) => {
      audioRef.current ??= new Audio();
      const audio = audioRef.current;
      let playedBefore = 0;

      for (const segment of segments) {
        if (run !== runRef.current) return;

        if (audio.src !== segment.url) {
          audio.src = segment.url;
          audio.load();
        }

        await whenSeekable(audio);
        if (run !== runRef.current) return;

        audio.currentTime = segment.fromSeconds;

        const finished = new Promise<void>((resolve) => {
          const onTime = () => {
            if (run !== runRef.current) return done();

            setPositionSeconds(playedBefore + Math.max(0, audio.currentTime - segment.fromSeconds));
            if (audio.currentTime >= segment.toSeconds) done();
          };
          const done = () => {
            audio.removeEventListener("timeupdate", onTime);
            audio.removeEventListener("ended", done);
            audio.removeEventListener("error", done);
            resolve();
          };

          audio.addEventListener("timeupdate", onTime);
          audio.addEventListener("ended", done);
          audio.addEventListener("error", done);
        });

        try {
          await audio.play();
        } catch {
          break;
        }

        await finished;
        playedBefore += segment.toSeconds - segment.fromSeconds;
      }

      if (run !== runRef.current) return;

      audio.pause();
      setTarget(null);
      setPositionSeconds(0);
    },
    [],
  );

  const toggle = useCallback(
    (nextTarget: PlaybackTarget) => {
      const segments = getSegments(nextTarget);

      if (target === nextTarget || segments.length === 0) {
        stop();
        return;
      }

      const run = ++runRef.current;
      audioRef.current?.pause();
      setTarget(nextTarget);
      setPositionSeconds(0);
      void playSegments(segments, run);
    },
    [getSegments, playSegments, stop, target],
  );

  return { target, positionSeconds, toggle, stop };
}
