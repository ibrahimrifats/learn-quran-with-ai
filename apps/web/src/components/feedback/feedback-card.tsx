"use client";

import { X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { recordFeedbackSent } from "@/lib/feedback/engagement";
import { MESSAGE_MAX_LENGTH, submitFeedback, validateFeedback, type FeedbackError } from "@/lib/feedback/feedback-api";
import { loadBrowserSupabase } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

import { StarRating } from "./star-rating";

const THANKS_VISIBLE_MS = 4000;

type Status = "editing" | "sending" | "sent";

/**
 * The feedback form, as a small non-modal card: fixed to a corner (centred
 * on phones), so it never moves the page (no layout shift) and never traps
 * focus. Signed-in users give stars and/or a comment; guests also give an
 * email. Either a rating or a message is enough.
 */
export function FeedbackCard({ onClose }: { onClose: () => void }) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const user = useAuthUser();

  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>("editing");
  const [error, setError] = useState<FeedbackError | "tooFast" | "failed" | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (status !== "sent") return;
    const timer = window.setTimeout(onClose, THANKS_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [status, onClose]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;

    // Bots fill hidden fields; people never see this one. Pretend it worked.
    if (honeypot) {
      setStatus("sent");
      return;
    }

    const input = { rating, message, email, locale, pagePath: window.location.pathname };
    const problem = validateFeedback(input, Boolean(user));
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setStatus("sending");

    const supabase = await loadBrowserSupabase().catch(() => null);
    if (!supabase) {
      setError("failed");
      setStatus("editing");
      return;
    }

    const result = await submitFeedback(supabase, input, user?.id ?? null);

    if (result === "sent") {
      recordFeedbackSent();
      setStatus("sent");
      return;
    }
    setError(result);
    setStatus("editing");
  };

  return (
    <section
      role="dialog"
      aria-label={text.feedback.dialogLabel}
      className={cn("glass fixed bottom-4 z-50 rounded-[20px] p-5 shadow-elevation tablet:bottom-6", layoutClasses.feedbackPopup.card)}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={text.feedback.close}
        className="absolute end-3 top-3 grid size-8 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
      >
        <X aria-hidden="true" className="size-4" />
      </button>

      {status === "sent" ? (
        <div role="status" className="py-4 text-center">
          <p className="font-heading text-2xl font-semibold text-accent">{text.feedback.thanksTitle}</p>
          <p className="mt-2 text-sm text-muted">{text.feedback.thanksBody}</p>
        </div>
      ) : (
        <>
          <h2 className="pe-8 font-heading text-lg font-semibold">{text.feedback.title}</h2>
          <p className="mt-1 mb-3 text-sm leading-relaxed text-muted">{text.feedback.intro}</p>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
            <StarRating value={rating} onChange={setRating} label={text.feedback.ratingLabel} />

            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {text.feedback.messageLabel}
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={MESSAGE_MAX_LENGTH}
                rows={4}
                placeholder={text.feedback.messagePlaceholder}
                className="resize-none rounded-xl border border-line-2 bg-surface px-3 py-2 text-sm font-normal"
              />
              <span className="self-end text-xs font-normal text-muted tabular-nums">
                {text.feedback.characters(message.length, MESSAGE_MAX_LENGTH)}
              </span>
            </label>

            {!user && (
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {text.feedback.emailLabel}
                <input
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  className="h-10 rounded-xl border border-line-2 bg-surface px-3 text-sm font-normal"
                />
                <span className="text-xs font-normal text-muted">{text.feedback.emailHint}</span>
              </label>
            )}

            {/* Honeypot: hidden from people and screen readers, bots fill it. */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(event) => setHoneypot(event.target.value)}
              className="absolute -start-[9999px] size-0 opacity-0"
              name="website"
            />

            {error && (
              <p role="alert" className="text-sm text-bad">
                {text.feedback.errors[error]}
              </p>
            )}

            <Button type="submit" variant="gradient" disabled={status === "sending"}>
              {status === "sending" ? text.feedback.sending : text.feedback.send}
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
