"use client";

import { useEffect } from "react";

import { pronunciationConfig } from "@/config/pronunciation";

// The version in the URL is what makes a release reach installed apps: a new
// NEXT_PUBLIC_APP_VERSION is a new worker URL, so the browser installs it and
// the worker clears the old caches (see public/sw.js).
const SERVICE_WORKER_URL = `/sw.js?v=${encodeURIComponent(pronunciationConfig.appVersion)}`;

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

    const handleControllerChange = () => {
      if (!hadController || hasReloaded) return;
      hasReloaded = true; // guards against a reload loop
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

    navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
      .catch(() => {});

    return () => navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
  }, []);

  return null;
}
