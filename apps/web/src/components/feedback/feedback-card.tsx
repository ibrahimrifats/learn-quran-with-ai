"use client";

import { Check, Lock, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useUiText } from "@/i18n/ui-text/client";
import { recordFeedbackSent } from "@/lib/feedback/engagement";
import {
  FEEDBACK_AREAS,
  FEEDBACK_TYPES,
  MESSAGE_MAX_LENGTH,
  submitFeedback,
  validateFeedback,
  type FeedbackDeviceInfo,
  type FeedbackError,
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
 * Feedback popup matching `Noor Quran Home.html` ("Popups · Feedback"):
 * soft mint-sky-cream gradient surface with type chips, optional area chips,
 * conditional ayah/translation fields for Quran content reports, emoji rating,
 * optional reply email, and device info toggle.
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

    if (honeypot) {
      setStatus("sent");
      return;
    }

    const input = {
      type,
      area,
      ayahRef: type === "content" ? ayahRef : "",
      translationName: type === "content" ? translationName : "",
      rating,
      message,
      email,
      locale,
      pagePath: window.location.pathname,
      deviceInfo: includeDevice ? collectDeviceInfo(locale) : null,
    };

    const problem = validateFeedback(input);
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

  const doneMsg =
    type === "content" ? f.thanksContent : email.trim() ? f.thanksReply : f.thanksBody;
  const canSend = (rating !== null || message.trim().length > 0) && status !== "sending";

  return (
    <section
      role="dialog"
      aria-label={f.dialogLabel}
      className="fixed inset-x-3 bottom-3 z-50 max-h-[88dvh] overflow-y-auto rounded-[24px] border border-[#0A1812]/12 p-5 text-[#0B1210] shadow-[0_24px_60px_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,255,255,0.7)] tablet:inset-x-auto tablet:end-6 tablet:bottom-6 tablet:w-[440px] tablet:p-6 [background:radial-gradient(120%_140%_at_0%_0%,#C9F3E1_0%,rgba(201,243,225,0)_60%),radial-gradient(120%_140%_at_100%_0%,#C4E4FA_0%,rgba(196,228,250,0)_62%),radial-gradient(100%_120%_at_60%_130%,#FFF1D6_0%,rgba(255,241,214,0)_65%),#F6FAF8]"
    >
      {/* Mobile sheet grab handle */}
      <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#0B1210]/15 tablet:hidden" />

      {status === "sent" ? (
        <div role="status" className="py-5 text-center">
          <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-linear-to-br from-[#34D399] to-[#38BDF8] text-[#04130D] shadow-[0_12px_30px_rgba(52,211,153,0.4)]">
            <Check aria-hidden="true" className="size-8" strokeWidth={3} />
          </div>
          <h2 className="font-heading text-2xl font-semibold text-[#0B1210]">{f.thanksTitle}</h2>
          <p className="mt-1.5 text-sm text-[#4B5A54]">{doneMsg}</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-5 inline-flex h-11 items-center justify-center rounded-full border border-[#0A1812]/20 bg-white/75 px-7 text-sm font-semibold text-[#0B1210] hover:bg-white"
          >
            {f.done}
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-semibold text-[#0B1210]">{f.dialogLabel}</h2>
              <p className="mt-0.5 text-sm text-[#4B5A54]">{f.intro}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={f.close}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white/60 text-[#0B1210] hover:bg-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-3.5">
            {/* 1. Type chips */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0B1210]">{f.typeLabel}</span>
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_TYPES.map((k) => {
                  const active = type === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setType(k)}
                      className={cn(
                        "min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-all active:scale-[0.97]",
                        active
                          ? "border-[#0B1210] bg-[#0B1210] text-white"
                          : "border-[#0A1812]/15 bg-white/70 text-[#0B1210] hover:bg-white",
                      )}
                    >
                      {f.types[k]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Optional area chips */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0B1210]">
                {f.areaLabel} <i className="font-normal text-[#4B5A54]">{f.optional}</i>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_AREAS.map((item) => {
                  const active = area === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setArea((curr) => (curr === item ? null : item))}
                      className={cn(
                        "min-h-8 rounded-full border px-3 text-xs font-medium transition-all active:scale-[0.97]",
                        active
                          ? "border-[#0B1210] bg-[#0B1210] text-white"
                          : "border-[#0A1812]/15 bg-white/65 text-[#0B1210] hover:bg-white",
                      )}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Conditional Quran / translation error fields */}
            {type === "content" && (
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#0B1210]">
                  {f.ayahLabel} <i className="font-normal text-[#4B5A54]">{f.ayahHint}</i>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ayahRef}
                    onChange={(e) => setAyahRef(e.target.value)}
                    maxLength={32}
                    placeholder={f.ayahPlaceholder}
                    className="h-10 min-w-0 rounded-xl border border-[#0A1812]/15 bg-white/80 px-3 text-sm text-[#0B1210] placeholder:text-[#4B5A54]/70"
                  />
                  <input
                    type="text"
                    value={translationName}
                    onChange={(e) => setTranslationName(e.target.value)}
                    maxLength={120}
                    placeholder={f.translationPlaceholder}
                    className="h-10 min-w-0 rounded-xl border border-[#0A1812]/15 bg-white/80 px-3 text-sm text-[#0B1210] placeholder:text-[#4B5A54]/70"
                  />
                </div>
              </div>
            )}

            {/* 4. Message */}
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#0B1210]">{f.messageLabels[type]}</span>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={MESSAGE_MAX_LENGTH}
                rows={3}
                placeholder={f.messagePlaceholders[type]}
                className="min-w-0 resize-none rounded-xl border border-[#0A1812]/15 bg-white/80 px-3 py-2 text-sm text-[#0B1210] placeholder:text-[#4B5A54]/70"
              />
              <span className="self-end text-[11px] text-[#4B5A54] tabular-nums">
                {f.characters(message.length, MESSAGE_MAX_LENGTH)}
              </span>
            </label>

            {/* 5. Emoji face rating */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0B1210]">
                {f.title} <i className="font-normal text-[#4B5A54]">{f.optional}</i>
              </span>
              <div role="group" aria-label={f.ratingLabel} className="grid grid-cols-5 gap-1.5">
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
                        "grid h-11 place-items-center rounded-xl border text-xl transition-transform active:scale-95",
                        active
                          ? "border-[#0B1210] bg-[#0B1210]/10 ring-1 ring-[#0B1210]"
                          : "border-[#0A1812]/12 bg-white/70 hover:bg-white",
                      )}
                    >
                      {face.emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Optional reply email (for guests) */}
            {!user && (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#0B1210]">
                  {f.replyLabel} <i className="font-normal text-[#4B5A54]">{f.optional}</i>
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  placeholder={f.replyPlaceholder}
                  className="h-10 min-w-0 rounded-xl border border-[#0A1812]/15 bg-white/80 px-3 text-sm text-[#0B1210] placeholder:text-[#4B5A54]/70"
                />
              </label>
            )}

            {/* 7. Include device info switch */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-white/55 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0B1210]">{f.deviceInfoTitle}</p>
                <p className="text-[11px] leading-snug text-[#4B5A54]">
                  {includeDevice ? f.deviceInfoOn : f.deviceInfoOff}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={includeDevice}
                aria-label={f.deviceInfoTitle}
                onClick={() => setIncludeDevice((on) => !on)}
                className={cn(
                  "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                  includeDevice ? "bg-[#0B1210]" : "bg-[#0B1210]/20",
                )}
              >
                <span
                  className={cn(
                    "block size-5 rounded-full bg-white shadow transition-transform",
                    includeDevice ? "translate-x-5.5 rtl:-translate-x-5.5" : "translate-x-0.5 rtl:-translate-x-0.5",
                  )}
                />
              </button>
            </div>

            {/* Honeypot */}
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
              <p role="alert" className="text-xs font-medium text-red-700">
                {f.errors[error]}
              </p>
            )}

            <button
              type="submit"
              disabled={!canSend}
              className="h-12 w-full rounded-2xl bg-[#0B1210] text-sm font-semibold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35"
            >
              {status === "sending" ? f.sending : f.send}
            </button>

            <p className="flex items-start gap-2 text-[11px] leading-snug text-[#4B5A54]">
              <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <span>{f.privacyNote}</span>
            </p>
          </form>
        </>
      )}
    </section>
  );
}
