"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  OPEN_FEEDBACK_EVENT,
  PROGRESS_EVENT,
  isEligibleForPrompt,
  isReadingPath,
  loadEngagement,
  markShownThisSession,
  recordFeedbackDismissed,
  recordVisitToday,
  wasShownThisSession,
} from "@/lib/feedback/engagement";

// The card (form, stars, validation) is downloaded only when it is about to
// appear, so no reader pays for it on first load.
const FeedbackCard = dynamic(() => import("./feedback-card").then((module) => module.FeedbackCard), { ssr: false });

/** Wait after a finished check, so the popup never lands on top of the result. */
const SHOW_DELAY_MS = 6000;

type Reason = "automatic" | "requested";

/**
 * Owns when the feedback card shows. Mounted once in the locale layout.
 * Renders nothing until it is time, and stays quiet inside surah reading pages.
 */
export function FeedbackHost() {
  const pathname = usePathname();
  const inSurah = isReadingPath(pathname ?? "");
  const [reason, setReason] = useState<Reason | null>(null);

  const close = useCallback(() => {
    // Closing counts as "not now" for the rest of this session. Closing the
    // automatic popup also rests it for 2 days (after sending, doneAt keeps
    // it away for good); one opened from a button starts no wait.
    markShownThisSession();
    if (reason === "automatic") recordFeedbackDismissed();
    setReason(null);
  }, [reason]);

  useEffect(() => {
    recordVisitToday();
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    const evaluate = () => {
      window.clearTimeout(timer);
      if (inSurah || wasShownThisSession() || !isEligibleForPrompt(loadEngagement())) return;
      timer = window.setTimeout(() => setReason((current) => current ?? "automatic"), SHOW_DELAY_MS);
    };

    const open = () => setReason("requested");

    evaluate();
    window.addEventListener(PROGRESS_EVENT, evaluate);
    window.addEventListener(OPEN_FEEDBACK_EVENT, open);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(PROGRESS_EVENT, evaluate);
      window.removeEventListener(OPEN_FEEDBACK_EVENT, open);
    };
  }, [inSurah]);

  if (!reason || (inSurah && reason === "automatic")) return null;
  return <FeedbackCard onClose={close} />;
}
