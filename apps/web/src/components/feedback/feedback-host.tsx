"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

import {
  OPEN_FEEDBACK_EVENT,
  PROGRESS_EVENT,
  isEligibleForPrompt,
  loadEngagement,
  markShownThisSession,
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
 * Renders nothing until it is time.
 */
export function FeedbackHost() {
  const [reason, setReason] = useState<Reason | null>(null);

  const close = useCallback(() => {
    // Closing counts as "not now" for the rest of this session.
    markShownThisSession();
    setReason(null);
  }, []);

  useEffect(() => {
    recordVisitToday();

    let timer: number | undefined;
    const evaluate = () => {
      window.clearTimeout(timer);
      if (wasShownThisSession() || !isEligibleForPrompt(loadEngagement())) return;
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
  }, []);

  if (!reason) return null;
  return <FeedbackCard onClose={close} />;
}
