"use client";

import { useEffect, useRef } from "react";

import { scheduleIdleTask } from "@/lib/offline/idle-task";

interface LoopingVideoProps {
  src: string;
  /** Leave out to paint the poster as a CSS background instead (see HeroSection). */
  poster?: string;
  className?: string;
}

/**
 * Muted, looping, decorative background video. It never autoplays for
 * people who ask for reduced motion; they see the poster image instead.
 * It plays only while visible, so a copy hidden by CSS (e.g. the other
 * theme's hero video) downloads nothing, and only after the page has loaded.
 */
export function LoopingVideo({ src, poster, className }: LoopingVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncPlayback = () => {
      video.muted = true;

      // Hidden by CSS (installed app on phones, or the other theme): playing
      // would download the whole video for nothing.
      if (reducedMotion.matches || video.getClientRects().length === 0) {
        video.pause();
        return;
      }

      // Autoplay can be refused (e.g. iOS Low Power Mode); the poster stays visible then.
      video.play().catch(() => {});
    };

    // The video starts after the page has loaded and gone idle: its ~1.7 MB
    // would otherwise share the network with the poster (the LCP), fonts and
    // scripts. The poster shows until then, so nothing looks different.
    let cancelIdle = () => {};
    const startWhenIdle = () => {
      cancelIdle = scheduleIdleTask(syncPlayback, 3000);
    };
    if (document.readyState === "complete") startWhenIdle();
    else window.addEventListener("load", startWhenIdle, { once: true });

    reducedMotion.addEventListener("change", syncPlayback);
    // A theme toggle can show or hide this video without a re-render.
    const themeObserver = new MutationObserver(syncPlayback);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      window.removeEventListener("load", startWhenIdle);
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
      // "none": play() above starts the download, only for a visible video.
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      className={className}
    >
      <source src={src} type="video/webm" />
    </video>
  );
}
