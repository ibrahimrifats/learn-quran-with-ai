import type { SupabaseClient } from "@supabase/supabase-js";

export const MESSAGE_MAX_LENGTH = 1000;

export interface FeedbackInput {
  rating: number | null;
  message: string;
  email: string;
  locale: string;
  pagePath: string;
}

export type FeedbackError = "contentRequired" | "emailRequired" | "emailInvalid" | "messageTooLong";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * The same rules the database enforces (CHECK constraints), run first so the
 * user gets a clear message before any network call. The database stays the
 * real gate: this is convenience, not security.
 */
export function validateFeedback(input: FeedbackInput, isSignedIn: boolean): FeedbackError | null {
  const message = input.message.trim();

  if (message.length > MESSAGE_MAX_LENGTH) return "messageTooLong";
  if (input.rating === null && message.length === 0) return "contentRequired";

  if (!isSignedIn) {
    const email = input.email.trim();
    if (email.length === 0) return "emailRequired";
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) return "emailInvalid";
  }

  return null;
}

export type SubmitResult = "sent" | "tooFast" | "failed";

/**
 * Stores one feedback row. Signed-in users send their id (the database checks
 * it equals auth.uid()); guests send the email they typed.
 */
export async function submitFeedback(
  supabase: SupabaseClient,
  input: FeedbackInput,
  userId: string | null,
): Promise<SubmitResult> {
  const message = input.message.trim();

  const { error } = await supabase.from("feedback").insert({
    user_id: userId,
    email: userId ? null : input.email.trim(),
    rating: input.rating,
    message: message.length > 0 ? message : null,
    locale: input.locale.slice(0, 12),
    page_path: input.pagePath.slice(0, 200),
  });

  if (!error) return "sent";
  // P0001 is raised by the database's one-per-minute spam brake.
  return error.code === "P0001" ? "tooFast" : "failed";
}
