"use client";

import { MessageSquareHeart } from "lucide-react";

import { useUiText } from "@/i18n/ui-text/client";
import { OPEN_FEEDBACK_EVENT } from "@/lib/feedback/engagement";
import { cn } from "@/lib/utils";

/**
 * A plain button that asks FeedbackHost to open the feedback card. A custom
 * event keeps the footer (a Server Component) and the settings sheet free of
 * any shared state or provider.
 */
export function OpenFeedbackButton({
  className,
  iconClassName = "text-accent",
  showIcon = false,
}: {
  className?: string;
  iconClassName?: string;
  showIcon?: boolean;
}) {
  const text = useUiText();

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_FEEDBACK_EVENT))}
      className={cn("flex min-h-9 items-center gap-2 text-start", className)}
    >
      {showIcon && <MessageSquareHeart aria-hidden="true" className={cn("size-4 shrink-0", iconClassName)} />}
      {text.feedback.open}
    </button>
  );
}
