"use client";

import { useEffect, useRef } from "react";

import { getSharedAudioContext } from "@/lib/reader/shared-audio-context";
import { cn } from "@/lib/utils";

const BAR_COUNT = 28;
/** Quiet rooms still show a small flicker; speech fills the bar. */
const GAIN = 4.5;
const MIN_SCALE = 0.08;

/**
 * Live microphone level, drawn as bars that scroll from the end to the start
 * (newest at the end), like a voice memo. It shows the learner that the mic
 * really hears them.
 *
 * Performance: the bars are updated straight on the DOM inside
 * requestAnimationFrame, not through React state, so 60 updates a second
 * never re-render the reader. Each frame is O(fftSize + BAR_COUNT).
 */
export function MicLevelMeter({ stream, className }: { stream: MediaStream | null; className?: string }) {
  const barsRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = barsRef.current;
    const context = getSharedAudioContext();
    if (!stream || !container || !context) return;

    // Already unlocked by the mic tap (see shared-audio-context.ts); this only
    // helps desktop browsers, which allow it after any earlier click.
    if (context.state !== "running") void context.resume().catch(() => {});

    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);

    const samples = new Uint8Array(analyser.fftSize);
    const levels = new Array<number>(BAR_COUNT).fill(MIN_SCALE);
    const bars = Array.from(container.children) as HTMLElement[];
    let frame = 0;

    const draw = () => {
      analyser.getByteTimeDomainData(samples);

      // Root mean square of the wave around its 128 midpoint: the loudness now.
      let sum = 0;
      for (const sample of samples) {
        const value = (sample - 128) / 128;
        sum += value * value;
      }
      const level = Math.min(1, Math.max(MIN_SCALE, Math.sqrt(sum / samples.length) * GAIN));

      levels.shift();
      levels.push(level);
      bars.forEach((bar, index) => {
        bar.style.transform = `scaleY(${levels[index]})`;
      });

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      // The context is shared and stays open: closing it would lock audio again until the next tap.
      source.disconnect();
      bars.forEach((bar) => (bar.style.transform = `scaleY(${MIN_SCALE})`));
    };
  }, [stream]);

  return (
    <span ref={barsRef} aria-hidden="true" className={cn("flex h-8 items-center gap-[3px]", className)}>
      {Array.from({ length: BAR_COUNT }, (_, index) => (
        <span
          key={index}
          style={{ transform: `scaleY(${MIN_SCALE})` }}
          className="h-full w-[3px] shrink-0 rounded-full bg-accent transition-transform duration-75"
        />
      ))}
    </span>
  );
}
