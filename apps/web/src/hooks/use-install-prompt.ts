"use client";

import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function detectIos() {
  const { userAgent, maxTouchPoints } = window.navigator;
  const isIpadOnDesktopMode = userAgent.includes("Macintosh") && maxTouchPoints > 1;

  return /iPad|iPhone|iPod/.test(userAgent) || isIpadOnDesktopMode;
}

function detectStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches;
}

export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Read once after mount: these values only exist in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsIos(detectIos());
    setIsInstalled(detectStandalone());

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return false;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);

    return outcome === "accepted";
  }, [deferredPrompt]);

  return {
    canPromptInstall: deferredPrompt !== null,
    isIos,
    isInstalled,
    promptInstall,
  };
}
