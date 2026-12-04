/**
 * When to ask for feedback, decided from counters kept in this browser only
 * (localStorage). Nothing is sent to a server, so it costs nothing at scale
 * and respects privacy.
 *
 * Rules: ask after the reader finished 2 recitation checks AND visited on 5
 * different days inside a 30-day window. If 30 days pass without reaching 5
 * days, counting starts again from day 1. Closing the popup hides it for the
 * rest of the session; sending feedback stops it from asking again.
 *
 * Everything here is a pure function of (state, today), so it is easy to
 * test; storage is a thin wrapper at the bottom.
 */

export const REQUIRED_CHECKS = 2;
export const REQUIRED_DAYS = 5;
export const WINDOW_DAYS = 30;

export interface EngagementState {
  /** Finished recitation checks (capped, we only compare with REQUIRED_CHECKS). */
  checks: number;
  /** Distinct local calendar days ("YYYY-MM-DD") with a visit, inside the window. */
  days: string[];
  /** First day of the current window; null before the first visit. */
  windowStart: string | null;
  /** Set when feedback was sent. Never ask again automatically. */
  doneAt: string | null;
}

export const EMPTY_ENGAGEMENT: EngagementState = { checks: 0, days: [], windowStart: null, doneAt: null };

const DAY_MS = 86_400_000;

/** Whole days between two "YYYY-MM-DD" strings (DST-proof: both parsed as UTC). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

export function toLocalDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function registerVisit(state: EngagementState, today: string): EngagementState {
  if (state.windowStart === null) return { ...state, days: [today], windowStart: today };

  // The window ran out before reaching the goal: start again at day 1.
  if (daysBetween(state.windowStart, today) >= WINDOW_DAYS) {
    return { ...state, days: [today], windowStart: today };
  }

  if (state.days.includes(today)) return state;
  return { ...state, days: [...state.days, today] };
}

export function registerCheck(state: EngagementState): EngagementState {
  return { ...state, checks: Math.min(state.checks + 1, REQUIRED_CHECKS) };
}

export function markFeedbackDone(state: EngagementState, today: string): EngagementState {
  return { ...state, doneAt: today };
}

export function isEligibleForPrompt(state: EngagementState): boolean {
  return state.doneAt === null && state.checks >= REQUIRED_CHECKS && state.days.length >= REQUIRED_DAYS;
}

// --- storage (browser only; every access guarded: private mode can throw) ---

const STORAGE_KEY = "noor.feedback.v1";
const SESSION_KEY = "noor.feedback.shown";
export const PROGRESS_EVENT = "noor:feedback-progress";

function isState(value: unknown): value is EngagementState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Record<string, unknown>;
  return (
    typeof state.checks === "number" &&
    Array.isArray(state.days) &&
    state.days.every((day) => typeof day === "string") &&
    (state.windowStart === null || typeof state.windowStart === "string") &&
    (state.doneAt === null || typeof state.doneAt === "string")
  );
}

export function loadEngagement(): EngagementState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isState(parsed) ? parsed : EMPTY_ENGAGEMENT;
  } catch {
    return EMPTY_ENGAGEMENT;
  }
}

function saveEngagement(state: EngagementState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function recordVisitToday() {
  const before = loadEngagement();
  const after = registerVisit(before, toLocalDay(new Date()));
  if (after !== before) saveEngagement(after);
}

/** Call when a recitation check ended after the reader recited at least one word. */
export function recordRecitationCheck() {
  saveEngagement(registerCheck(loadEngagement()));
}

export function recordFeedbackSent() {
  saveEngagement(markFeedbackDone(loadEngagement(), toLocalDay(new Date())));
}

export function wasShownThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function markShownThisSession() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {}
}

/** Fired by the footer and settings buttons; FeedbackHost opens the card. */
export const OPEN_FEEDBACK_EVENT = "noor:open-feedback";
