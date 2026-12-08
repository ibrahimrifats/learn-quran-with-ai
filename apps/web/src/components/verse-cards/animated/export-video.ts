import { ayahAudioSources } from "@/config/recitation";
import {
  sceneAtTime,
  type AnimatedLook,
  type AnimatedMotion,
  type AnimatedTimeline,
} from "@/lib/verse-cards/animated-timing";
import { NOOR_HEIGHTS, NOOR_WIDTH, type CardOptions } from "@/lib/verse-cards/card-types";
import { muxMp4, type AudioSample, type VideoSample } from "@/lib/verse-cards/mp4-muxer";

import { drawAnimatedFrame, preloadAnimatedAssets, type AnimatedSceneData } from "./animated-canvas";

export const VIDEO_FPS = 30;

export interface ExportVideoParams {
  scenes: readonly AnimatedSceneData[];
  timeline: AnimatedTimeline;
  look: AnimatedLook;
  motion: AnimatedMotion;
  options: CardOptions;
  includeAudio: boolean;
  followRecitation: boolean;
  reciterCredit: string;
  onProgress: (percent: number) => void;
  signal: AbortSignal;
}

export interface ExportedVideo {
  blob: Blob;
  format: "mp4" | "webm";
  width: number;
  height: number;
  audioCorsBlocked: boolean;
  elapsedMs: number;
}

export function supportsWebCodecsMp4(): boolean {
  return typeof window !== "undefined" && typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined";
}

async function fetchAudioBuffer(surah: number, ayah: number, ctx: BaseAudioContext, signal: AbortSignal): Promise<AudioBuffer | null> {
  for (const url of ayahAudioSources(surah, ayah)) {
    try {
      const response = await fetch(url, { mode: "cors", signal });
      if (!response.ok) continue;
      const bytes = await response.arrayBuffer();
      return await ctx.decodeAudioData(bytes.slice(0));
    } catch {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
      // CORS or network error on this source: try next fallback source.
    }
  }
  return null;
}

/**
 * Fetches and mixes each scene's recitation MP3 onto a single OfflineAudioContext
 * timeline matching `timeline.scenes[i].startMs`. Returns null if CORS blocks
 * all remote audio fetches so the caller can still export video cleanly.
 */
async function renderMixedAudio(
  scenes: readonly AnimatedSceneData[],
  timeline: AnimatedTimeline,
  signal: AbortSignal,
): Promise<{ buffer: AudioBuffer; sampleRate: number } | null> {
  const sampleRate = 48_000;
  const durationSec = Math.max(0.5, timeline.totalDurationMs / 1000);
  const offline = new OfflineAudioContext(2, Math.ceil(durationSec * sampleRate), sampleRate);

  let decodedAny = false;
  for (let i = 0; i < scenes.length; i++) {
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    const audioBuf = await fetchAudioBuffer(scenes[i].surah, scenes[i].ayah, offline, signal);
    if (!audioBuf) continue;
    decodedAny = true;
    const source = offline.createBufferSource();
    source.buffer = audioBuf;
    source.connect(offline.destination);
    const startSec = timeline.scenes[i].startMs / 1000;
    const maxSec = timeline.scenes[i].durationMs / 1000;
    source.start(startSec, 0, Math.min(audioBuf.duration, maxSec));
  }

  if (!decodedAny) return null;
  const rendered = await offline.startRendering();
  return { buffer: rendered, sampleRate };
}

async function encodeAacAudio(
  buffer: AudioBuffer,
  sampleRate: number,
  signal: AbortSignal,
): Promise<{ samples: AudioSample[]; description: Uint8Array } | null> {
  if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") return null;
  const config: AudioEncoderConfig = {
    codec: "mp4a.40.2",
    sampleRate,
    numberOfChannels: buffer.numberOfChannels,
    bitrate: 128_000,
  };
  const support = await AudioEncoder.isConfigSupported(config).catch(() => ({ supported: false }));
  if (!support.supported) return null;

  const samples: AudioSample[] = [];
  let description: Uint8Array | null = null;

  const encoder = new AudioEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      if (meta?.decoderConfig?.description && !description) {
        description = new Uint8Array(meta.decoderConfig.description as ArrayBuffer);
      }
      samples.push({ data, timestampUs: chunk.timestamp, durationUs: chunk.duration ?? 21_333 });
    },
    error: () => {},
  });

  encoder.configure(config);

  const chunkFrames = 1024;
  const channels = buffer.numberOfChannels;
  for (let offset = 0; offset < buffer.length; offset += chunkFrames) {
    if (signal.aborted) {
      encoder.close();
      throw new DOMException("Cancelled", "AbortError");
    }
    const frames = Math.min(chunkFrames, buffer.length - offset);
    const planar = new Float32Array(frames * channels);
    for (let ch = 0; ch < channels; ch++) {
      planar.set(buffer.getChannelData(ch).subarray(offset, offset + frames), ch * frames);
    }
    const audioData = new AudioData({
      format: "f32-planar",
      sampleRate,
      numberOfFrames: frames,
      numberOfChannels: channels,
      timestamp: Math.round((offset / sampleRate) * 1_000_000),
      data: planar,
    });
    encoder.encode(audioData);
    audioData.close();
  }

  await encoder.flush();
  encoder.close();
  if (!description || samples.length === 0) return null;
  return { samples, description };
}

async function pickH264Codec(width: number, height: number): Promise<string | null> {
  const candidates = ["avc1.420028", "avc1.4d0028", "avc1.640028", "avc1.42E01F"];
  for (const codec of candidates) {
    const check = await VideoEncoder.isConfigSupported({
      codec,
      width,
      height,
      bitrate: 5_000_000,
      framerate: VIDEO_FPS,
      avc: { format: "avc" },
    }).catch(() => ({ supported: false }));
    if (check.supported) return codec;
  }
  return null;
}

const yieldToMain = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

async function exportWithWebCodecs(params: ExportVideoParams): Promise<ExportedVideo> {
  const start = performance.now();
  const width = NOOR_WIDTH;
  const height = NOOR_HEIGHTS[params.options.ratio];
  const codec = await pickH264Codec(width, height);
  if (!codec) return exportWithMediaRecorder(params);

  await document.fonts.ready;
  const assets = await preloadAnimatedAssets(params.look);

  let audioCorsBlocked = false;
  let encodedAudio: { samples: AudioSample[]; description: Uint8Array; sampleRate: number; channelCount: number } | null = null;
  if (params.includeAudio) {
    const mixed = await renderMixedAudio(params.scenes, params.timeline, params.signal);
    if (!mixed) {
      audioCorsBlocked = true;
    } else {
      const aac = await encodeAacAudio(mixed.buffer, mixed.sampleRate, params.signal);
      if (aac) {
        encodedAudio = { ...aac, sampleRate: mixed.sampleRate, channelCount: mixed.buffer.numberOfChannels };
      }
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const videoSamples: VideoSample[] = [];
  let videoDescription: Uint8Array | null = null;
  const frameDurationUs = Math.round(1_000_000 / VIDEO_FPS);

  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      if (meta?.decoderConfig?.description && !videoDescription) {
        videoDescription = new Uint8Array(meta.decoderConfig.description as ArrayBuffer);
      }
      videoSamples.push({
        data,
        timestampUs: chunk.timestamp,
        durationUs: chunk.duration ?? frameDurationUs,
        isKeyframe: chunk.type === "key",
      });
    },
    error: (err) => {
      throw err;
    },
  });

  encoder.configure({
    codec,
    width,
    height,
    bitrate: 5_000_000,
    framerate: VIDEO_FPS,
    avc: { format: "avc" },
  });

  const totalFrames = Math.max(1, Math.ceil((params.timeline.totalDurationMs / 1000) * VIDEO_FPS));
  const credit = params.includeAudio && !audioCorsBlocked ? params.reciterCredit : null;

  try {
    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
      if (params.signal.aborted) throw new DOMException("Cancelled", "AbortError");
      const timeMs = (frameIndex / VIDEO_FPS) * 1000;
      const active = sceneAtTime(params.timeline, timeMs);
      if (active) {
        drawAnimatedFrame(ctx, {
          scene: params.scenes[active.sceneIndex],
          sceneIndex: active.sceneIndex,
          timeline: params.timeline,
          localTimeMs: active.localTimeMs,
          fadeOutAlpha: active.fadeOutAlpha,
          look: params.look,
          motion: params.motion,
          options: params.options,
          followRecitation: params.followRecitation,
          reciterCredit: credit,
          assets,
        });
      }

      const frame = new VideoFrame(canvas, {
        timestamp: frameIndex * frameDurationUs,
        duration: frameDurationUs,
      });
      encoder.encode(frame, { keyFrame: frameIndex % (VIDEO_FPS * 2) === 0 });
      frame.close();

      if (frameIndex % 4 === 0) {
        params.onProgress(Math.min(98, Math.round(((frameIndex + 1) / totalFrames) * 98)));
        // Yield so the UI stays responsive and Cancel clicks are handled immediately.
        await yieldToMain();
      }
    }

    await encoder.flush();
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }

  if (!videoDescription || videoSamples.length === 0) {
    throw new Error("Video encoder produced no samples");
  }

  const mp4Bytes = muxMp4(
    {
      width,
      height,
      videoDescription,
      audio: encodedAudio
        ? {
            sampleRate: encodedAudio.sampleRate,
            channelCount: encodedAudio.channelCount,
            description: encodedAudio.description,
          }
        : undefined,
    },
    videoSamples,
    encodedAudio?.samples ?? [],
  );

  params.onProgress(100);
  const copy = new Uint8Array(mp4Bytes.byteLength);
  copy.set(mp4Bytes);
  return {
    blob: new Blob([copy.buffer], { type: "video/mp4" }),
    format: "mp4",
    width,
    height,
    audioCorsBlocked,
    elapsedMs: Math.round(performance.now() - start),
  };
}

/** Fallback when WebCodecs VideoEncoder is missing (e.g. older Safari): real-time MediaRecorder WebM. */
async function exportWithMediaRecorder(params: ExportVideoParams): Promise<ExportedVideo> {
  const start = performance.now();
  const width = NOOR_WIDTH;
  const height = NOOR_HEIGHTS[params.options.ratio];
  await document.fonts.ready;
  const assets = await preloadAnimatedAssets(params.look);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const stream = canvas.captureStream(VIDEO_FPS);
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    recorder.onerror = () => reject(new Error("MediaRecorder failed"));
  });

  recorder.start();
  const totalMs = Math.max(500, params.timeline.totalDurationMs);
  const t0 = performance.now();

  await new Promise<void>((resolve, reject) => {
    const step = () => {
      if (params.signal.aborted) {
        recorder.stop();
        reject(new DOMException("Cancelled", "AbortError"));
        return;
      }
      const elapsed = performance.now() - t0;
      const active = sceneAtTime(params.timeline, elapsed);
      if (active) {
        drawAnimatedFrame(ctx, {
          scene: params.scenes[active.sceneIndex],
          sceneIndex: active.sceneIndex,
          timeline: params.timeline,
          localTimeMs: active.localTimeMs,
          fadeOutAlpha: active.fadeOutAlpha,
          look: params.look,
          motion: params.motion,
          options: params.options,
          followRecitation: params.followRecitation,
          reciterCredit: null,
          assets,
        });
      }
      params.onProgress(Math.min(99, Math.round((elapsed / totalMs) * 100)));
      if (elapsed >= totalMs) {
        recorder.stop();
        resolve();
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  });

  const blob = await done;
  params.onProgress(100);
  return {
    blob,
    format: "webm",
    width,
    height,
    audioCorsBlocked: params.includeAudio,
    elapsedMs: Math.round(performance.now() - start),
  };
}

export function exportAnimatedVideo(params: ExportVideoParams): Promise<ExportedVideo> {
  if (supportsWebCodecsMp4()) return exportWithWebCodecs(params);
  return exportWithMediaRecorder(params);
}

export function videoFileName(surah: number, firstAyah: number, lastAyah: number, format: "mp4" | "webm") {
  const range = firstAyah === lastAyah ? `${firstAyah}` : `${firstAyah}-${lastAyah}`;
  return `noor-${surah}-${range}.${format}`;
}
