"use client";

import { Check, Lock } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { useCurrentLocale } from "@/components/navigation/locale-link";
import { PopupSheet } from "@/components/ui/popup-sheet";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { recordFeedbackSent } from "@/lib/feedback/engagement";
import {
  FEEDBACK_AREAS,
  FEEDBACK_TYPES,
  MESSAGE_MAX_LENGTH,
  submitFeedback,
  validateFeedback,
  type FeedbackDeviceInfo,
  type FeedbackType,
} from "@/lib/feedback/feedback-api";
import { loadBrowserSupabase } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

const THANKS_VISIBLE_MS = 5000;
const FACES = [
  { value: 1, emoji: "😞", label: "1" },
  { value: 2, emoji: "🙁", label: "2" },
  { value: 3, emoji: "😐", label: "3" },
  { value: 4, emoji: "🙂", label: "4" },
  { value: 5, emoji: "😍", label: "5" },
] as const;

type Status = "editing" | "sending" | "sent";

function collectDeviceInfo(locale: string): FeedbackDeviceInfo {
  const standalone =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true);
  return {
    language: locale,
    online: typeof navigator !== "undefined" ? navigator.onLine : true,
    standalone: Boolean(standalone),
    viewport: typeof window !== "undefined" ? `${window.innerWidth}x${window.innerHeight}` : "",
    platform: typeof navigator !== "undefined" ? (navigator.platform || "web").slice(0, 40) : "web",
  };
}

/**
 * Feedback popup: a fixed-height card with a photo header, type chips,
 * optional area chips, ayah/translation fields for Quran content reports,
 * emoji rating, optional reply email and a device info switch. The fields
 * scroll; Submit is pinned below them and always pressable, and a missing
 * answer is shown with a red border on the field instead of a disabled button.
 */
export function FeedbackCard({ onClose }: { onClose: () => void }) {
  const text = useUiText();
  const f = text.feedback;
  const locale = useCurrentLocale();
  const user = useAuthUser();

  const [type, setType] = useState<FeedbackType>("idea");
  const [area, setArea] = useState<string | null>(null);
  const [ayahRef, setAyahRef] = useState("");
  const [translationName, setTranslationName] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [includeDevice, setIncludeDevice] = useState(true);
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>("editing");
  /** A send that failed after validation passed (network, spam brake). */
  const [sendError, setSendError] = useState<"tooFast" | "failed" | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const formId = useId();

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

  const buildInput = (deviceInfo: FeedbackDeviceInfo | null) => ({
    type,
    area,
    ayahRef: type === "content" ? ayahRef : "",
    translationName: type === "content" ? translationName : "",
    rating,
    message,
    email,
    locale,
    pagePath: typeof window !== "undefined" ? window.location.pathname : "",
    deviceInfo,
  });

  // After the first Submit, fields are re-checked on every change, so the red
  // border goes away the moment the reader fixes it.
  const fieldError = triedSubmit ? validateFeedback(buildInput(null)) : null;
  const messageInvalid = fieldError === "contentRequired" || fieldError === "messageTooLong";
  const ratingInvalid = fieldError === "contentRequired";
  const emailInvalid = fieldError === "emailInvalid" || fieldError === "emailRequired";
  const shownError = fieldError ?? sendError;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;

    if (honeypot) {
      setStatus("sent");
      return;
    }

    const input = buildInput(includeDevice ? collectDeviceInfo(locale) : null);
    const problem = validateFeedback(input);
    if (problem) {
      setTriedSubmit(true);
      // Focusing also scrolls the field into view inside the card.
      if (problem === "emailInvalid" || problem === "emailRequired") emailRef.current?.focus();
      else messageRef.current?.focus();
      return;
    }

    setSendError(null);
    setStatus("sending");

    const supabase = await loadBrowserSupabase().catch(() => null);
    if (!supabase) {
      setSendError("failed");
      setStatus("editing");
      return;
    }

    const result = await submitFeedback(supabase, input, user?.id ?? null);
    if (result === "sent") {
      recordFeedbackSent();
      setStatus("sent");
      return;
    }
    setSendError(result);
    setStatus("editing");
  };

  const doneMsg =
    type === "content" ? f.thanksContent : email.trim() ? f.thanksReply : f.thanksBody;

  const hero = (
    <>
      <h2 className="font-heading text-2xl leading-tight font-bold drop-shadow-sm">{f.heroTitle}</h2>
      <p className="mt-1 text-sm font-medium text-white/90">{f.heroSubtitle}</p>
    </>
  );

  if (status === "sent") {
    return (
      <PopupSheet
        label={f.dialogLabel}
        closeLabel={f.close}
        onClose={onClose}
        heroSrc="/popups/feedback-prayer.webp"
        heroStyle="title"
        heroContent={hero}
        className={layoutClasses.feedbackPopup.card}
        footer={
          <button type="button" onClick={onClose} className={PRIMARY_BUTTON}>
            {f.done}
          </button>
        }
      >
        <div role="status" className="py-6 text-center">
          <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-accent text-on-accent">
            <Check aria-hidden="true" className="size-8" strokeWidth={3} />
          </div>
          <p className="font-heading text-2xl font-semibold">{f.thanksTitle}</p>
          <p className="mt-1.5 text-sm text-muted">{doneMsg}</p>
        </div>
      </PopupSheet>
    );
  }

  return (
    <PopupSheet
      label={f.dialogLabel}
      closeLabel={f.close}
      onClose={onClose}
      heroSrc="/popups/feedback-prayer.webp"
      heroStyle="title"
      heroContent={hero}
      className={layoutClasses.feedbackPopup.card}
      footer={
        <div className="flex flex-col gap-2.5">
          {shownError && (
            <p role="alert" className="text-xs font-medium text-bad">
              {f.errors[shownError]}
            </p>
          )}
          {/* Always pressable: an incomplete form answers with red borders, not a greyed-out button. */}
          <button type="submit" form={formId} aria-busy={status === "sending"} className={PRIMARY_BUTTON}>
            {status === "sending" ? f.sending : f.send}
          </button>
          <p className="flex items-start gap-2 text-[11px] leading-snug text-muted">
            <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>{f.privacyNote}</span>
          </p>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Field label={f.typeLabel}>
          <div className="flex flex-wrap gap-2">
            {FEEDBACK_TYPES.map((k) => (
              <Chip key={k} active={type === k} onClick={() => setType(k)}>
                {f.types[k]}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label={f.areaLabel} hint={f.optional}>
          <div className="flex flex-wrap gap-2">
            {FEEDBACK_AREAS.map((item) => (
              <Chip key={item} active={area === item} onClick={() => setArea((curr) => (curr === item ? null : item))}>
                {item}
              </Chip>
            ))}
          </div>
        </Field>

        {type === "content" && (
          <Field label={f.ayahLabel} hint={f.ayahHint}>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={ayahRef}
                onChange={(e) => setAyahRef(e.target.value)}
                maxLength={32}
                placeholder={f.ayahPlaceholder}
                aria-label={f.ayahLabel}
                className={cn(TEXT_INPUT, "h-11")}
              />
              <input
                type="text"
                value={translationName}
                onChange={(e) => setTranslationName(e.target.value)}
                maxLength={120}
                placeholder={f.translationPlaceholder}
                aria-label={f.translationPlaceholder}
                className={cn(TEXT_INPUT, "h-11")}
              />
            </div>
          </Field>
        )}

        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{f.messageLabels[type]}</span>
          <textarea
            ref={messageRef}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={MESSAGE_MAX_LENGTH}
            rows={4}
            placeholder={f.messagePlaceholders[type]}
            aria-invalid={messageInvalid || undefined}
            className={cn(TEXT_INPUT, "resize-none py-2.5")}
          />
          <span className="self-end text-[11px] text-muted tabular-nums">
            {f.characters(message.length, MESSAGE_MAX_LENGTH)}
          </span>
        </label>

        <Field label={f.title} hint={f.optional}>
          <div
            role="group"
            aria-label={f.ratingLabel}
            className={cn("grid grid-cols-5 gap-2 rounded-2xl", ratingInvalid && "ring-2 ring-bad ring-offset-2 ring-offset-surface")}
          >
            {FACES.map((face) => {
              const active = rating === face.value;
              return (
                <button
                  key={face.value}
                  type="button"
                  aria-pressed={active}
                  aria-label={f.starLabel(face.value)}
                  onClick={() => setRating((curr) => (curr === face.value ? null : face.value))}
                  className={cn(
                    "grid h-12 place-items-center rounded-xl border text-2xl transition-transform active:scale-95",
                    active ? "border-accent bg-accent/10 ring-1 ring-accent" : "border-line-2 bg-surface hover:bg-surface-2",
                  )}
                >
                  {face.emoji}
                </button>
              );
            })}
          </div>
        </Field>

        {!user && (
          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold">
              {f.replyLabel} <i className="font-normal text-muted">({f.optional})</i>
            </span>
            <input
              ref={emailRef}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              placeholder={f.replyPlaceholder}
              aria-invalid={emailInvalid || undefined}
              className={cn(TEXT_INPUT, "h-11")}
            />
          </label>
        )}

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2/60 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{f.deviceInfoTitle}</p>
            <p className="text-xs leading-snug text-muted">{includeDevice ? f.deviceInfoOn : f.deviceInfoOff}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={includeDevice}
            aria-label={f.deviceInfoTitle}
            onClick={() => setIncludeDevice((on) => !on)}
            className={cn(
              "relative h-7 w-12 shrink-0 rounded-full transition-colors",
              includeDevice ? "bg-accent" : "bg-line-2",
            )}
          >
            <span
              className={cn(
                "block size-6 rounded-full bg-white shadow transition-transform",
                includeDevice ? "translate-x-5.5 rtl:-translate-x-5.5" : "translate-x-0.5 rtl:-translate-x-0.5",
              )}
            />
          </button>
        </div>

        {/* Honeypot: hidden from people, filled in by bots. */}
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
      </form>
    </PopupSheet>
  );
}

const PRIMARY_BUTTON =
  "h-12 w-full rounded-2xl bg-accent text-[15px] font-semibold text-on-accent transition-transform active:scale-[0.98] aria-busy:opacity-70";

/** Red border via aria-invalid, so the same attribute tells screen readers the field needs fixing. */
const TEXT_INPUT =
  "min-w-0 rounded-xl border border-line-2 bg-surface-2/50 px-3 text-sm text-text outline-none placeholder:text-muted focus:border-accent aria-invalid:border-bad aria-invalid:ring-1 aria-invalid:ring-bad";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">
        {label} {hint && <i className="font-normal text-muted">({hint})</i>}
      </span>
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border px-4 text-[13px] font-medium transition-all active:scale-[0.97]",
        active ? "border-accent bg-accent text-on-accent" : "border-line-2 bg-surface text-text hover:bg-surface-2",
      )}
    >
      {children}
    </button>
  );
}
