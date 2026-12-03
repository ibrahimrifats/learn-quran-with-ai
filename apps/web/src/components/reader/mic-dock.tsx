import { Eye, LoaderCircle, Mic, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import type { UiText } from "@/i18n/ui-text/build-ui-text";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

import type { ReaderSession } from "./hooks/use-reader-session";
import { useSetupProgress } from "./hooks/use-setup-progress";
import { MicPermissionPanel } from "./mic-permission-panel";

interface MicDockProps {
  session: ReaderSession;
  className?: string;
}

// Text is passed in (not read here) because hooks only work inside components.
function getDockCopy(session: ReaderSession, text: UiText, setupPercent: number | null) {
  const { mode, isListening, stats, engineState } = session;

  if (engineState.status === "loading") {
    return [text.mic.preparing, text.mic.preparingDetail(setupPercent)];
  }

  if (engineState.status === "error" && !isListening) {
    return [text.mic.errors[engineState.reason], text.mic.retry];
  }

  if (isListening) return [text.mic.listening, text.mic.listeningSub];

  if (stats.isFinished) {
    const detail = mode === "read" ? text.mic.finishedRead : text.mic.finishedAccuracy(stats.accuracyPercent);
    return [text.mic.finished, detail];
  }

  return text.mic.titles[mode];
}

export function MicDock({ session, className }: MicDockProps) {
  const text = useUiText();
  const { isListening, stats, permissionDialog, engineState } = session;

  const isPreparing = engineState.status === "loading";
  // Real progress at the start and end, a quicker simulated middle (see setup-progress.ts).
  const setupPercent = useSetupProgress(isPreparing ? engineState.progress : null, isPreparing);
  const [title, subtitle] = getDockCopy(session, text, setupPercent);
  const barPercent = setupPercent ?? stats.progressPercent;

  return (
    <aside
      aria-label={text.mic.dockLabel}
      className={cn(
        "relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2.5 rounded-[20px] border border-line bg-surface px-4 py-3",
        "[grid-template-areas:'mic_txt_act'_'bar_bar_bar'] desktop:gap-x-4 desktop:gap-y-3.5 desktop:rounded-3xl desktop:px-5 desktop:py-4",
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={isListening}
        aria-busy={isPreparing}
        aria-label={isListening ? text.mic.stop : text.mic.start}
        disabled={isPreparing}
        onClick={session.toggleMicrophone}
        className={cn(
          "mic-orb grid place-items-center rounded-full [grid-area:mic] hover:brightness-105 disabled:cursor-wait disabled:hover:brightness-100",
          layoutClasses.reader.micButton,
        )}
        data-listening={isListening}
      >
        {/* White disc with a dark icon, centred on the grainy orb. */}
        <span className="grid size-7 place-items-center rounded-full bg-white text-[#111] desktop:size-8">
          {isPreparing ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none desktop:size-[18px]"
              strokeWidth={2.5}
            />
          ) : (
            <Mic aria-hidden="true" fill="currentColor" className="size-4 desktop:size-[18px]" strokeWidth={2} />
          )}
        </span>
      </button>

      <div className="min-w-0 [grid-area:txt]">
        <b
          className={cn("block text-base font-semibold", engineState.status === "error" && !isListening && "text-bad")}
        >
          {title}
        </b>
        <span className="mt-0.5 block text-sm leading-snug text-muted max-tablet:hidden">{subtitle}</span>
      </div>

      <div className="flex gap-2 [grid-area:act]">
        {session.mode === "memorize" && (
          <Button
            variant="glass"
            size="icon"
            title={session.isPeekingAll ? text.mic.hideAll : text.mic.peekAll}
            aria-label={session.isPeekingAll ? text.mic.hideAll : text.mic.peekAll}
            onClick={session.togglePeekAll}
          >
            <Eye aria-hidden="true" className="size-4" strokeWidth={2} />
          </Button>
        )}

        <Button
          variant="glass"
          size="icon"
          title={text.mic.startOver}
          aria-label={text.mic.startOver}
          onClick={session.reset}
        >
          <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} />
        </Button>
      </div>

      <div
        role="progressbar"
        aria-label={isPreparing ? text.mic.preparingProgress : text.mic.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={barPercent}
        className="h-1.5 overflow-hidden rounded-full bg-surface-2 [grid-area:bar]"
      >
        <i
          className="block h-full rounded-full bg-brand-gradient-x transition-[width] duration-300"
          style={{ width: `${barPercent}%` }}
        />
      </div>

      {permissionDialog && (
        <MicPermissionPanel
          dialog={permissionDialog}
          onAllow={session.allowMicrophone}
          onDismiss={session.dismissPermissionDialog}
        />
      )}
    </aside>
  );
}
