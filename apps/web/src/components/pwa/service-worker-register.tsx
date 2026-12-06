"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BUILD_ID } from "@/config/build";
import { isUpdateBlocked } from "@/lib/pwa/update-guard";
import { isNewerBuild, isPlainSameTabClick, PERIODIC_CHECK_MS, shouldCheck, updateAction } from "@/lib/pwa/update-policy";

import { UpdateToast } from "./update-toast";

const workerUrl = (buildId: string) => `/sw.js?v=${encodeURIComponent(buildId)}`;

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
 * Brings every deploy to open tabs and installed apps without a hard refresh.
 *
 * 1. Notice: the page asks the server for its build id when it opens, when it
 *    comes back on screen or online, on page changes, and every 10 minutes.
 * 2. Install: a newer id is registered as the worker (its URL carries the id),
 *    which drops the old caches (public/sw.js) and takes over the page.
 * 3. Apply at a safe moment: right away if the app has just opened, otherwise
 *    on the reader's next link tap (a full page load), or from the toast.
 *    Never in the middle of a recitation or while typing (update-guard.ts).
 *
 * Next.js `deploymentId` (next.config.ts) covers the other half: a client
 * navigation that reaches a newer server becomes a full page load.
 */
export function ServiceWorkerRegister() {
  const pathname = usePathname();
  const [updateReady, setUpdateReady] = useState(false);
  const [toastDismissed, setToastDismissed] = useState(false);
  const checkRef = useRef<() => void>(() => {});

  useEffect(() => {
    // In development a caching worker serves stale bundles and hides edits.
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    // Only a worker *replacing* an older one is an update. On the very first
    // install there is no controller yet, and reloading would be a pointless flash.
    const hadController = Boolean(navigator.serviceWorker.controller);
    let hasReloaded = false;
    let lastCheck = 0;

    const reloadOnce = () => {
      if (hasReloaded) return; // guards against a reload loop
      hasReloaded = true;
      window.location.reload();
    };

    const handleControllerChange = () => {
      if (!hadController) return;
      if (updateAction(performance.now(), isUpdateBlocked()) === "reload-now") reloadOnce();
      else setUpdateReady(true);
    };

    const register = (buildId: string) =>
      navigator.serviceWorker.register(workerUrl(buildId), { scope: "/", updateViaCache: "none" }).catch(() => {});

    const check = async () => {
      if (!shouldCheck(Date.now(), lastCheck, navigator.onLine)) return;
      lastCheck = Date.now();
      const latest = await serverBuildId();
      if (latest && isNewerBuild(latest, BUILD_ID)) await register(latest);
    };
    checkRef.current = () => void check();

    const handleVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    // Phones resume an installed app from memory (back-forward cache) without re-running scripts.
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void check();
    };
    const handleOnline = () => void check();
    const timer = window.setInterval(handleVisible, PERIODIC_CHECK_MS);

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    document.addEventListener("visibilitychange", handleVisible);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("online", handleOnline);

    void register(BUILD_ID).then(check);

    return () => {
      window.clearInterval(timer);
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      document.removeEventListener("visibilitychange", handleVisible);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  // A page change is a natural moment to look (throttled in check()).
  useEffect(() => {
    checkRef.current();
  }, [pathname]);

  // Once the new version is installed, the next link tap loads it as a full
  // page instead of a client navigation inside the old code. Capture phase on
  // document runs before Next.js' own link handler on the React root.
  useEffect(() => {
    if (!updateReady) return;

    const handleClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement)) return;

      const plain = isPlainSameTabClick(
        event,
        { href: link.href, target: link.target, hasDownload: link.hasAttribute("download") },
        window.location,
      );
      if (!plain) return;

      event.preventDefault();
      event.stopPropagation();
      window.location.assign(link.href);
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [updateReady]);

  if (!updateReady || toastDismissed) return null;
  return <UpdateToast onRefresh={() => window.location.reload()} onDismiss={() => setToastDismissed(true)} />;
}
