"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { TakeRecording } from "@/lib/reader/take-clips";

interface ActiveRecording {
  /** Recordings started before the last clear() are thrown away when they stop. */
  generation: number;
  isCancelled: boolean;
  recorder: MediaRecorder | null;
  stream: MediaStream | null;
  startedAt: number;
  stoppedAt: number;
}

// The voice as the learner hears it, not cleaned up for a call.
const VOICE_CONSTRAINTS: MediaTrackConstraints = { echoCancellation: false, noiseSuppression: false };

const stopTracks = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop());

/**
 * Records the learner's voice while they practise, beside the AI model's own
 * microphone stream (which stays inside the model's frame).
 *
 * Privacy: the audio lives only in this tab's memory as Blob URLs. It is
 * never uploaded, and clear() or leaving the page deletes it.
 *
 * Soft failure: without MediaRecorder or a second microphone stream, practice
 * works as before and `isUnavailable` lets the report say so.
 */
export function useTakeRecorder() {
  const [recordings, setRecordings] = useState<TakeRecording[]>([]);
  const [isUnavailable, setIsUnavailable] = useState(false);

  const activeRef = useRef<ActiveRecording | null>(null);
  const generationRef = useRef(0);
  const urlsRef = useRef<string[]>([]);

  const start = useCallback(async () => {
    if (activeRef.current) return;

    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setIsUnavailable(true);
      return;
    }

    const active: ActiveRecording = {
      generation: generationRef.current,
      isCancelled: false,
      recorder: null,
      stream: null,
      startedAt: 0,
      stoppedAt: 0,
    };
    activeRef.current = active;

    try {
      active.stream = await navigator.mediaDevices.getUserMedia({ audio: VOICE_CONSTRAINTS });
    } catch {
      if (activeRef.current === active) activeRef.current = null;
      setIsUnavailable(true);
      return;
    }

    // Stopped while the browser was still opening the microphone.
    if (active.isCancelled) {
      stopTracks(active.stream);
      return;
    }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(active.stream);
    active.recorder = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    recorder.onstop = () => {
      stopTracks(active.stream);
      if (active.generation !== generationRef.current || chunks.length === 0) return;

      const url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
      urlsRef.current.push(url);

      const durationSeconds = Math.max(0, (active.stoppedAt - active.startedAt) / 1000);
      setRecordings((previous) => [...previous, { url, startedAt: active.startedAt, durationSeconds }]);
    };

    recorder.start(1000);
    active.startedAt = performance.now();
    setIsUnavailable(false);
  }, []);

  const stop = useCallback(() => {
    const active = activeRef.current;
    if (!active) return;

    activeRef.current = null;
    active.stoppedAt = performance.now();

    if (active.recorder && active.recorder.state !== "inactive") active.recorder.stop();
    else active.isCancelled = true;
  }, []);

  /** Deletes every finished recording. One still running is kept: it is the new take's. */
  const clear = useCallback(() => {
    generationRef.current += 1;
    if (activeRef.current) activeRef.current.generation = generationRef.current;

    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
    setRecordings([]);
  }, []);

  useEffect(
    () => () => {
      generationRef.current += 1;
      const active = activeRef.current;
      if (active?.recorder && active.recorder.state !== "inactive") active.recorder.stop();
      stopTracks(active?.stream ?? null);
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  return { recordings, isUnavailable, start, stop, clear };
}
