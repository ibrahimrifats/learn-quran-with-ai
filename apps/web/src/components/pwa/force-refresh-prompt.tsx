"use client";

import { Check, LoaderCircle, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { activityStore } from "@/lib/activity/activity-store";
import { loadEngagement, toLocalDay } from "@/lib/feedback/engagement";
import { DATA_CACHE, PREFS_CACHE } from "@/lib/offline/cache-names";
import {
  FORCE_REFRESH_DONE_KEY,
  cachesToClear,
  dayOfTimestamp,
  earliestDay,
  shouldForceRefresh,
} from "@/lib/pwa/force-refresh-policy";
import { lastReadStore } from "@/lib/reader/last-read";
import { cn } from "@/lib/utils";

/**
 * TEMPORARY (December 2026): delete with lib/pwa/force-refresh-policy.ts.
 *
 * There is no install date for guests, so "first seen" is the earliest day
 * found in what this device already stores: the activity log, the feedback
 * counter and the last-read position. A reader with none of it is new.
 */
function readFirstSeenDay(): string | null {
  const activity = activityStore.read();
  return earliestDay([
    ...Object.keys(activity.days),
    ...activity.recent.map((entry) => entry.day),
    loadEngagement().windowStart,
    dayOfTimestamp(lastReadStore.read()?.at),
  ]);
}

function isDone(): boolean {
  try {
    return window.localStorage.getItem(FORCE_REFRESH_DONE_KEY) !== null;
  } catch {
    // Storage blocked: the flag could never be saved, so asking would loop.
    return true;
  }
}

/** Removes the old worker and the page and asset caches, then loads the page from the network. */
async function hardRefresh() {
  try {
    window.localStorage.setItem(FORCE_REFRESH_DONE_KEY, new Date().toISOString());
  } catch {}

  try {
    const registrations = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(cachesToClear(names, [DATA_CACHE, PREFS_CACHE]).map((name) => caches.delete(name)));
    }
  } finally {
    // Reload even if clearing failed: the reader still gets the newest page.
    window.location.reload();
  }
}

/**
 * One-time "Refresh to get the update" popup for readers first seen on or
 * before 8 December 2026. Modal and without a close button by request: it
 * appears only while online, so the refresh always works, and only once.
 */
export function ForceRefreshPrompt() {
  const text = useUiText();
  const [isOpen, setIsOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const evaluate = () => {
      const show = shouldForceRefresh({
        firstSeenDay: readFirstSeenDay(),
        today: toLocalDay(new Date()),
        isDone: isDone(),
        isOnline: navigator.onLine,
      });
      if (show) setIsOpen(true);
    };

    evaluate();
    // Opened offline: ask as soon as the connection is back.
    window.addEventListener("online", evaluate);
    return () => window.removeEventListener("online", evaluate);
  }, []);

  // The only control: focus stays on it, so keyboard users can't tab behind the modal.
  useEffect(() => {
    if (!isOpen) return;
    buttonRef.current?.focus();
    const keepFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", keepFocus);
    return () => document.removeEventListener("keydown", keepFocus);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/40 p-4 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="force-refresh-title"
        aria-describedby="force-refresh-body"
        className={cn("glass flex flex-col items-center gap-3 rounded-3xl p-6 text-center shadow-elevation", layoutClasses.forceRefresh.card)}
      >
        <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-accent/10 text-accent">
          <RefreshCw className="size-6" strokeWidth={2} />
        </span>
        <h2 id="force-refresh-title" className="font-heading text-lg font-semibold">
          {text.update.forceTitle}
        </h2>
        <p id="force-refresh-body" className="text-sm leading-relaxed text-muted">
          {text.update.forceBody}
        </p>
        <div className="w-full rounded-2xl bg-surface-2 p-4 text-start">
          <h3 className="mb-2 text-xs font-semibold tracking-[0.06em] text-accent uppercase">
            {text.update.forceFeaturesTitle}
          </h3>
          <ul className="flex flex-col gap-1.5 text-sm font-medium">
            {text.update.forceFeatures.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <Check aria-hidden="true" className="size-4 shrink-0 text-accent" strokeWidth={2.5} />
                {feature}
              </li>
            ))}
          </ul>
        </div>
        <Button
          ref={buttonRef}
          variant="gradient"
          disabled={isRefreshing}
          onClick={() => {
            setIsRefreshing(true);
            void hardRefresh();
          }}
          className="mt-2 w-full"
        >
          {isRefreshing ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
          ) : (
            <RefreshCw aria-hidden="true" className="size-4" />
          )}
          {text.update.refresh}
        </Button>
      </div>
    </div>
  );
}
