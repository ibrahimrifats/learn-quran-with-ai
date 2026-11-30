"use client";

import { useEffect, useRef } from "react";

interface LoopingVideoProps {
  src: string;
  poster: string;
  className?: string;
}

/**
 * Muted, looping, decorative background video. It never autoplays for
 * people who ask for reduced motion; they see the poster image instead.
 */
export function LoopingVideo({ src, poster, className }: LoopingVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncPlayback = () => {
      video.muted = true;

      if (reducedMotion.matches) {
        video.pause();
        return;
      }

      // Autoplay can be refused (e.g. iOS Low Power Mode); the poster stays visible then.
      video.play().catch(() => {});
    };

    syncPlayback();
    reducedMotion.addEventListener("change", syncPlayback);

    return () => reducedMotion.removeEventListener("change", syncPlayback);
  }, []);

  return (
    <video
      ref={videoRef}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      className={className}
    >
      <source src={src} type="video/webm" />
    </video>
  );
}
