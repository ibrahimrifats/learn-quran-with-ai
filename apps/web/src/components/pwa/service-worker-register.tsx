"use client";

import { useEffect } from "react";

import { BUILD_ID } from "@/config/build";

const workerUrl = (buildId: string) => `/sw.js?v=${encodeURIComponent(buildId)}`;

/** A reader coming back to an open tab is checked at most this often. */
const RECHECK_MS = 30 * 60 * 1000;

/**
 * The build the server runs now. HEAD skips the service worker (it only
 * answers GET), and /sw.js is tiny and never cached, so this is one small
 * request. null when offline or on any error: then nothing changes.
 */
async function serverBuildId() {
  try {
    const response = await fetch("/sw.js", { method: "HEAD", cache: "no-store" });
    return response.ok ? response.headers.get("X-Noor-Build") : null;
  } catch {
    return null;
  }
}

/**
 * The worker's URL carries the build id (src/config/build.ts), and every
 * deploy has a new one, so a new deploy installs a new worker that drops the
 * old caches (see public/sw.js), and the page reloads once.
 *
 * A page opened from the worker's cache is the previous build's HTML, with
 * the previous worker URL in it, and could stay one visit behind. So the
 * page asks the server for its build id, and if it is newer, registers that
 * worker itself.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    // In development a caching worker serves stale bundles and hides edits.
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    // Only a worker *replacing* an older one should reload the page. On the
    // very first install there is no controller yet, and reloading would be
    // a pointless flash.
    const hadController = Boolean(navigator.serviceWorker.controller);
    let hasReloaded = false;
    let lastCheck = 0;

    const handleControllerChange = () => {
      if (!hadController || hasReloaded) return;
      hasReloaded = true; // guards against a reload loop
      window.location.reload();
    };

    const register = (buildId: string) =>
      navigator.serviceWorker.register(workerUrl(buildId), { scope: "/", updateViaCache: "none" }).catch(() => {});

    const checkForNewBuild = async () => {
      if (!navigator.onLine || Date.now() - lastCheck < RECHECK_MS) return;
      lastCheck = Date.now();
      const latest = await serverBuildId();
      if (latest && latest !== BUILD_ID) await register(latest);
    };

    // Coming back to a tab or an installed app left open for days.
    const handleVisible = () => {
      if (document.visibilityState === "visible") void checkForNewBuild();
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    document.addEventListener("visibilitychange", handleVisible);

    void register(BUILD_ID).then(checkForNewBuild);

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      document.removeEventListener("visibilitychange", handleVisible);
    };
  }, []);

  return null;
}
