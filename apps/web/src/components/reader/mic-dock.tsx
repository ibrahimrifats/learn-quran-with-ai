import { Eye, Mic, RotateCcw, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { getUiText } from "@/i18n/ui-text";
import { cn } from "@/lib/utils";

import type { ReaderSession } from "./hooks/use-reader-session";
import { MicPermissionPanel } from "./mic-permission-panel";

interface MicDockProps {
  session: ReaderSession;
  className?: string;
}

function getDockCopy(session: ReaderSession) {
  const text = getUiText();
  const { mode, isListening, stats } = session;

  if (isListening) return [text.mic.listening, text.mic.listeningSub];

  if (stats.isFinished) {
    const detail =
      mode === "read" ? text.mic.finishedRead : text.mic.finishedAccuracy(stats.accuracyPercent);
    return [text.mic.finished, detail];
  }

  return text.mic.titles[mode];
}

export function MicDock({ session, className }: MicDockProps) {
  const text = getUiText();
  const [title, subtitle] = getDockCopy(session);
  const { isListening, stats, permissionDialog } = session;


  return (
    <aside
      aria-label={text.mic.dockLabel}
      className={cn(
        "relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2.5 rounded-[20px] border border-line bg-surface px-4 py-3 shadow-elevation",
        "[grid-template-areas:'mic_txt_act'_'bar_bar_bar'] desktop:gap-x-4 desktop:gap-y-3.5 desktop:rounded-3xl desktop:px-5 desktop:py-4",
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={isListening}
        aria-label={isListening ? text.mic.stop : text.mic.start}
        onClick={session.toggleMicrophone}
        className={cn(
          "grid place-items-center rounded-full bg-brand-gradient shadow-glow [grid-area:mic] hover:brightness-107",
          layoutClasses.reader.micButton,
          isListening && "animate-mic-pulse motion-reduce:animate-none",
        )}
      >
        {isListening ? (
          <Square aria-hidden="true" className="size-7" fill="currentColor" strokeWidth={0} />
        ) : (
          <Mic aria-hidden="true" className="size-[26px] desktop:size-[30px]" strokeWidth={2} />
        )}
      </button>

      <div className="min-w-0 [grid-area:txt]">
        <b className="block text-base font-semibold">{title}</b>
        <span className="mt-0.5 block text-sm leading-snug text-muted max-tablet:hidden">
          {subtitle}
        </span>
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
        aria-label={text.mic.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={stats.progressPercent}
        className="h-1.5 overflow-hidden rounded-full bg-surface-2 [grid-area:bar]"
      >
        <i
          className="block h-full rounded-full bg-brand-gradient-x transition-[width] duration-300"
          style={{ width: `${stats.progressPercent}%` }}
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
