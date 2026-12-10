/**
 * When to ask for feedback, decided from counters kept in this browser only
 * (localStorage + sessionStorage). Nothing is sent to a server.
 *
 * Rules: count each session visit once; once the reader has visited at least
 * 2 times (`REQUIRED_VISITS = 2`), show the feedback popup (at most once per
 * session) until they submit feedback once (`doneAt !== null`). Closing it
 * without sending waits 2 days (`DISMISS_COOLDOWN_MS`) before it asks again.
 */

export const REQUIRED_VISITS = 2;
export const REQUIRED_CHECKS = 2;
export const REQUIRED_DAYS = 5;
export const WINDOW_DAYS = 30;
/** After "close" without sending, the popup rests this long before it asks again. */
export const DISMISS_COOLDOWN_MS = 2 * 86_400_000;

export interface EngagementState {
  /** Number of distinct visits (counted once per session). */
  visits: number;
  /** Finished recitation checks (kept for backward compatibility). */
  checks: number;
  /** Distinct local calendar days ("YYYY-MM-DD") with a visit. */
  days: string[];
  /** First day of the current window; null before the first visit. */
  windowStart: string | null;
  /** Set when feedback was sent. Never ask again automatically. */
  doneAt: string | null;
  /** When the automatic popup was last closed without sending (ms since epoch). */
  dismissedAt: number | null;
}

export const EMPTY_ENGAGEMENT: EngagementState = {
  visits: 0,
  checks: 0,
  days: [],
  windowStart: null,
  doneAt: null,
  dismissedAt: null,
};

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
  const nextVisits = state.visits + 1;
  if (state.windowStart === null) {
    return { ...state, visits: nextVisits, days: [today], windowStart: today };
  }
  if (daysBetween(state.windowStart, today) >= WINDOW_DAYS) {
    return { ...state, visits: nextVisits, days: [today], windowStart: today };
  }
  const days = state.days.includes(today) ? state.days : [...state.days, today];
  return { ...state, visits: nextVisits, days };
}

export function registerCheck(state: EngagementState): EngagementState {
  return { ...state, checks: Math.min(state.checks + 1, REQUIRED_CHECKS) };
}

export function markFeedbackDone(state: EngagementState, today: string): EngagementState {
  return { ...state, doneAt: today };
}

export function markFeedbackDismissed(state: EngagementState, now: number): EngagementState {
  return { ...state, dismissedAt: now };
}

/**
 * Eligible once the user has visited at least 2 times, hasn't submitted
 * feedback yet, and didn't close the popup in the last 2 days.
 */
export function isEligibleForPrompt(state: EngagementState, now = Date.now()): boolean {
  const isResting = state.dismissedAt !== null && now - state.dismissedAt < DISMISS_COOLDOWN_MS;
  return state.doneAt === null && state.visits >= REQUIRED_VISITS && !isResting;
}

/**
 * True while the reader is inside a surah or single-ayah reading page
 * (`/[locale]/surah/<slug>` or `/[locale]/surah/<slug>/<ayah>`).
 * The feedback popup stays hidden there so it never interrupts reading or recitation.
 */
export function isReadingPath(pathname: string): boolean {
  return /(?:^|\/)surah\/[^/]+/.test(pathname);
}

// --- storage (browser only; every access guarded: private mode can throw) ---

const STORAGE_KEY = "noor.feedback.v1";
const SESSION_KEY = "noor.feedback.shown";
const SESSION_VISIT_KEY = "noor.feedback.visit-counted";
export const PROGRESS_EVENT = "noor:feedback-progress";

function parseState(value: unknown): EngagementState {
  if (typeof value !== "object" || value === null) return EMPTY_ENGAGEMENT;
  const raw = value as Record<string, unknown>;
  const days = Array.isArray(raw.days) && raw.days.every((d) => typeof d === "string") ? raw.days : [];
  const visits = typeof raw.visits === "number" && Number.isFinite(raw.visits) ? raw.visits : days.length;
  const checks = typeof raw.checks === "number" && Number.isFinite(raw.checks) ? raw.checks : 0;
  const windowStart = typeof raw.windowStart === "string" ? raw.windowStart : null;
  const doneAt = typeof raw.doneAt === "string" ? raw.doneAt : null;
  const dismissedAt = typeof raw.dismissedAt === "number" && Number.isFinite(raw.dismissedAt) ? raw.dismissedAt : null;
  return { visits, checks, days, windowStart, doneAt, dismissedAt };
}

export function loadEngagement(): EngagementState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseState(JSON.parse(raw)) : EMPTY_ENGAGEMENT;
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

/** Counts a visit once per browser session so page reloads within one session don't double-count. */
export function recordVisitToday() {
  try {
    if (window.sessionStorage.getItem(SESSION_VISIT_KEY) === "1") return;
    window.sessionStorage.setItem(SESSION_VISIT_KEY, "1");
  } catch {}
  const before = loadEngagement();
  saveEngagement(registerVisit(before, toLocalDay(new Date())));
}

export function recordRecitationCheck() {
  saveEngagement(registerCheck(loadEngagement()));
}

/** "Not now" on the automatic popup: rest for 2 days. */
export function recordFeedbackDismissed() {
  saveEngagement(markFeedbackDismissed(loadEngagement(), Date.now()));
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
