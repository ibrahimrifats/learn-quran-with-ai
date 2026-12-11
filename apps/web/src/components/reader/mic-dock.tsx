import { ChartNoAxesColumn, Eye, LoaderCircle, Mic, RotateCcw, Square } from "lucide-react";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { UiText } from "@/i18n/ui-text/build-ui-text";
import { useUiText } from "@/i18n/ui-text/client";
import { holdUpdates } from "@/lib/pwa/update-guard";
import { unlockSharedAudioContext } from "@/lib/reader/shared-audio-context";
import { cn } from "@/lib/utils";

import type { ReaderSession } from "./hooks/use-reader-session";
import { useRotatingStep } from "./hooks/use-rotating-step";
import { useSetupProgress } from "./hooks/use-setup-progress";
import { MicLevelMeter } from "./mic-level-meter";
import { MicPermissionPanel } from "./mic-permission-panel";

interface MicDockProps {
  session: ReaderSession;
  /** The recorder's live microphone stream, for the level meter (null when not recording). */
  liveStream: MediaStream | null;
  /** Opens the session report sheet (phones and narrow windows, where it isn't beside the ayat). */
  onOpenStats: () => void;
  className?: string;
}

/** How long each waiting message stays while the model downloads. */
const TIP_INTERVAL_MS = 4000;
/** An open slower than this (a slow phone, the SDK still starting) gets a spinner, so the tap never looks ignored. */
const SLOW_OPEN_MS = 1200;

/** True once `isActive` has stayed true for `delayMs`. */
function useDelayedFlag(isActive: boolean, delayMs: number) {
  const [isLate, setIsLate] = useState(false);

  useEffect(() => {
    if (!isActive) return;
    const timer = window.setTimeout(() => setIsLate(true), delayMs);
    return () => {
      window.clearTimeout(timer);
      setIsLate(false);
    };
  }, [isActive, delayMs]);

  return isActive && isLate;
}

// Text is passed in (not read here) because hooks only work inside components.
function getDockCopy(
  session: ReaderSession,
  text: UiText,
  setupPercent: number | null,
  tipStep: number,
  isSlowOpen: boolean,
) {
  const { mode, isListening, stats, engineState } = session;

  if (engineState.status === "loading") {
    // No download reported: the model is on the device and usually opens in
    // under a second, so the bar keeps its usual text unless it takes longer.
    if (engineState.progress === null) {
      return isSlowOpen ? [text.mic.preparing, text.mic.titles[mode][1]] : text.mic.titles[mode];
    }
    return [text.mic.preparingTitle(tipStep), text.mic.preparingDetail(setupPercent)];
  }

  // A short red "Failed", with the reason under it; the mic button retries.
  if (engineState.status === "error" && !isListening) {
    return [text.mic.failed, text.mic.errors[engineState.reason]];
  }

  if (isListening) return [session.isCatchingUp ? text.mic.catchingUp : text.mic.listening, text.mic.listeningSub];

  if (stats.isFinished) {
    const detail = mode === "read" ? text.mic.finishedRead : text.mic.finishedTapReload(stats.accuracyPercent);
    return [text.mic.finished, detail];
  }

  return text.mic.titles[mode];
}

/**
 * Floating voice bar (design): statistics, what is happening, Start over
 * (the whole surah) and the mic button. While the learner recites, live level bars replace the subtitle so
 * they can see the microphone hears them. A thin line along the bottom shows
 * the model download, then the progress through the surah.
 */
export function MicDock({ session, liveStream, onOpenStats, className }: MicDockProps) {
  const text = useUiText();
  const { isListening, stats, permissionDialog, engineState } = session;

  const isPreparing = engineState.status === "loading";
  // Real progress at the start and end, a quicker simulated middle (see setup-progress.ts).
  const setupPercent = useSetupProgress(isPreparing ? engineState.progress : null, isPreparing);
  // The one-time model download (progress is null when the model is only opening).
  const isDownloading = isPreparing && engineState.progress !== null;
  const tipStep = useRotatingStep(isDownloading, TIP_INTERVAL_MS);
  const isSlowOpen = useDelayedFlag(isPreparing && !isDownloading, SLOW_OPEN_MS);
  const showSpinner = isDownloading || isSlowOpen;
  const [title, subtitle] = getDockCopy(session, text, setupPercent, tipStep, isSlowOpen);
  const barPercent = isDownloading ? (setupPercent ?? 0) : stats.progressPercent;
  const isError = engineState.status === "error" && !isListening;
  const hasStats = stats.processedWords > 0;
  const micLabel = isListening ? text.mic.stop : isError ? text.mic.retry : text.mic.start;

  // An app update never reloads mid-recitation or mid-download of the model.
  useEffect(() => (isListening || isPreparing ? holdUpdates("mic") : undefined), [isListening, isPreparing]);

  return (
    <aside
      aria-label={text.mic.dockLabel}
      className={cn(
        // Wide layouts hide the stats button, so the text needs its own start gap.
          "relative isolate flex items-center gap-2.5 rounded-[28px] border border-line bg-surface/95 py-2.5 ps-2.5 pe-2.5 shadow-elevation backdrop-blur-xl @min-[860px]:ps-5",
        isError && "border-bad/50",
        className,
      )}
    >
      {/* Blue water fills the bar as the model downloads (globals.css, water-fill). */}
      {isDownloading && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[28px]">
          <div className="water-fill" style={{ width: `${setupPercent ?? 0}%` }} />
        </div>
      )}
      {/* Narrow layouts only: on wide ones the report is beside the ayat. */}
      <Button
        variant="fill"
        size="icon"
        aria-label={isListening ? text.mic.statsLocked : text.mic.stats}
        title={isListening ? text.mic.statsLocked : text.mic.stats}
        aria-haspopup="dialog"
        // Locked while reciting: the statistics describe a take once it has ended.
        disabled={isListening}
        onClick={onOpenStats}
        // Blue once there is something to see (at least one word read), gray before.
        className={cn(
          "shrink-0 transition-[background-color,color,opacity,transform] duration-300 active:scale-95 disabled:opacity-40 @min-[860px]:hidden",
          hasStats && !isListening && "bg-sky-500 text-white hover:bg-sky-600 dark:bg-sky-600 dark:hover:bg-sky-500",
        )}
      >
        <ChartNoAxesColumn aria-hidden="true" className="size-5" strokeWidth={2} />
      </Button>

      <div className="min-w-0 flex-1">
        {/* Keyed by the text, so each new waiting message mounts again and rises in. */}
        <b
          key={title}
          className={cn(
            "block truncate text-[15px] font-semibold",
            isDownloading && "animate-text-rise motion-reduce:animate-none",
            isError && "text-bad",
          )}
        >
          {title}
        </b>
        {/* Said once by screen readers when a slow phone falls behind; the title shows it in place. */}
        <span className="sr-only" aria-live="polite">
          {isListening && session.isCatchingUp ? text.mic.catchingUp : ""}
        </span>
        {isListening && liveStream ? (
          <MicLevelMeter stream={liveStream} className="mt-0.5 h-5 overflow-hidden" />
        ) : (
          <span className="block truncate text-[13px] text-muted">{subtitle}</span>
        )}
      </div>

      {session.mode === "memorize" && (
        <Button
          variant="fill"
          size="iconSmall"
          title={session.isPeekingAll ? text.mic.hideAll : text.mic.peekAll}
          aria-label={session.isPeekingAll ? text.mic.hideAll : text.mic.peekAll}
          onClick={session.togglePeekAll}
        >
          <Eye aria-hidden="true" className="size-4" strokeWidth={2} />
        </Button>
      )}

      {/* Start over: clears the whole take and goes back to ayah 1 (while
          reciting, listening goes on from there). Each ayah keeps its own
          Read again button for repeating just that ayah. */}
      <Button
        variant="fill"
        size="iconSmall"
        title={text.mic.startOverSurah}
        aria-label={text.mic.startOverSurah}
        disabled={isPreparing || (!isListening && stats.processedWords === 0)}
        onClick={() => {
          unlockSharedAudioContext();
          session.startOver();
        }}
      >
        <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} />
      </Button>

      <button
        type="button"
        aria-pressed={isListening}
        aria-busy={isPreparing}
        aria-label={micLabel}
        title={micLabel}
        disabled={isPreparing}
        onClick={() => {
          // Inside the tap, before any await: phones only start audio from a gesture.
          unlockSharedAudioContext();
          void session.toggleMicrophone();
        }}
        className={cn(
          "relative grid size-12 shrink-0 place-items-center rounded-full text-white transition-colors disabled:cursor-wait",
          isListening ? "bg-bad" : "bg-text text-bg hover:opacity-90",
        )}
      >
        {/* A soft ring pulses while recording. */}
        {isListening && (
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-ping rounded-full bg-bad/40 motion-reduce:animate-none"
          />
        )}
        {/* Spinner for the download, or an open that is taking longer than usual. */}
        {showSpinner ? (
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" strokeWidth={2.5} />
        ) : isListening ? (
          <Square aria-hidden="true" fill="currentColor" className="relative size-4" strokeWidth={0} />
        ) : (
          <Mic aria-hidden="true" className="size-5" strokeWidth={2.25} />
        )}
      </button>

      <div
        role="progressbar"
        aria-label={isDownloading ? text.mic.preparingProgress : text.mic.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={barPercent}
        className="absolute inset-x-6 bottom-1 h-[3px] overflow-hidden rounded-full bg-surface-2"
      >
        <i className="block h-full bg-accent transition-[width] duration-300" style={{ width: `${barPercent}%` }} />
      </div>

      {permissionDialog && (
        <MicPermissionPanel
          dialog={permissionDialog}
          onAllow={() => {
            unlockSharedAudioContext();
            void session.allowMicrophone();
          }}
          onDismiss={session.dismissPermissionDialog}
        />
      )}
    </aside>
  );
}
