"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { TakeRecording } from "@/lib/reader/take-clips";
import { RECORDING_SAMPLE_RATE, encodeWav } from "@/lib/reader/wav-encoder";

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

/** Some browsers refuse the voice constraints on a second stream; plain audio still records. */
async function openMicrophone() {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: VOICE_CONSTRAINTS });
  } catch {
    return navigator.mediaDevices.getUserMedia({ audio: true });
  }
}

/**
 * The recording as WAV, so every browser can seek in it (see encodeWav), with
 * its real length. Falls back to the original file if it cannot be decoded.
 */
async function toSeekableRecording(blob: Blob, fallbackSeconds: number) {
  if (typeof OfflineAudioContext === "undefined") return { blob, durationSeconds: fallbackSeconds };

  try {
    const context = new OfflineAudioContext(1, 1, RECORDING_SAMPLE_RATE);
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    const channels = Array.from({ length: audio.numberOfChannels }, (_, index) => audio.getChannelData(index));

    return {
      blob: new Blob([encodeWav(channels, audio.sampleRate)], { type: "audio/wav" }),
      durationSeconds: audio.duration,
    };
  } catch {
    return { blob, durationSeconds: fallbackSeconds };
  }
}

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
  // The live microphone stream while recording, for the level meter.
  const [liveStream, setLiveStream] = useState<MediaStream | null>(null);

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
      active.stream = await openMicrophone();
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

    recorder.onstop = async () => {
      stopTracks(active.stream);
      if (active.generation !== generationRef.current || chunks.length === 0) return;

      const measuredSeconds = Math.max(0, (active.stoppedAt - active.startedAt) / 1000);
      const { blob, durationSeconds } = await toSeekableRecording(
        new Blob(chunks, { type: recorder.mimeType }),
        measuredSeconds,
      );
      // Start over may have run while the file was converting.
      if (active.generation !== generationRef.current) return;

      const url = URL.createObjectURL(blob);
      urlsRef.current.push(url);
      setRecordings((previous) => [...previous, { url, startedAt: active.startedAt, durationSeconds }]);
    };

    recorder.start(1000);
    active.startedAt = performance.now();
    setLiveStream(active.stream);
    setIsUnavailable(false);
  }, []);

  const stop = useCallback(() => {
    const active = activeRef.current;
    if (!active) return;

    activeRef.current = null;
    active.stoppedAt = performance.now();
    setLiveStream(null);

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

  return { recordings, isUnavailable, liveStream, start, stop, clear };
}
