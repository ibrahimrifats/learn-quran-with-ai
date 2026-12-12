"use client";

import { useEffect, useRef } from "react";

import { scheduleIdleTask } from "@/lib/offline/idle-task";

interface LoopingVideoProps {
  src: string;
  /** Leave out to paint the poster separately (see HeroSection). */
  poster?: string;
  className?: string;
}

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

/** Skip decorative 1.7 MB video on phones or constrained connections; the crisp WebP poster stays visible. */
function shouldSkipVideo(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (window.matchMedia("(max-width: 640.98px)").matches) return true;
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  if (connection?.saveData) return true;
  if (/2g|3g/.test(connection?.effectiveType ?? "")) return true;
  return false;
}

/**
 * Muted, looping, decorative background video.
 *
 * Starts only after the user's first interaction (scroll, pointer or key) plus
 * an idle window, on tablet/desktop with a fast connection. Waiting for first
 * interaction ensures Chrome finalises LCP on the fast WebP poster image
 * rather than recording a late first video frame as an 8s+ LCP.
 */
export function LoopingVideo({ src, poster, className }: LoopingVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hasInteracted = false;
    let cancelIdle = () => {};

    const syncPlayback = () => {
      video.muted = true;

      if (!hasInteracted || shouldSkipVideo() || video.getClientRects().length === 0) {
        video.pause();
        return;
      }

      // Autoplay can be refused (e.g. Low Power Mode); the poster stays visible then.
      video.play().catch(() => {});
    };

    const onFirstInteraction = () => {
      if (hasInteracted) return;
      hasInteracted = true;
      removeInteractionListeners();
      cancelIdle = scheduleIdleTask(syncPlayback, 1500);
    };

    const removeInteractionListeners = () => {
      window.removeEventListener("pointerdown", onFirstInteraction);
      window.removeEventListener("keydown", onFirstInteraction);
      window.removeEventListener("scroll", onFirstInteraction);
    };

    window.addEventListener("pointerdown", onFirstInteraction, { passive: true, once: true });
    window.addEventListener("keydown", onFirstInteraction, { passive: true, once: true });
    window.addEventListener("scroll", onFirstInteraction, { passive: true, once: true });

    reducedMotion.addEventListener("change", syncPlayback);
    // A theme toggle can show or hide this video without a re-render.
    const themeObserver = new MutationObserver(syncPlayback);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      removeInteractionListeners();
      cancelIdle();
      reducedMotion.removeEventListener("change", syncPlayback);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <video
      ref={videoRef}
      poster={poster}
      muted
      loop
      playsInline
      // "none": play() above starts the download only after interaction on a visible desktop video.
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      className={className}
    >
      <source src={src} type="video/webm" />
    </video>
  );
}
