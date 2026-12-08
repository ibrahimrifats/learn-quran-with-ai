import type { SupabaseClient } from "@supabase/supabase-js";

export const MESSAGE_MAX_LENGTH = 1000;
export const FEEDBACK_TYPES = ["bug", "idea", "content", "praise"] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

export const FEEDBACK_AREAS = ["Reading", "Read with AI", "Learn", "Ramadan", "Audio", "Offline", "Other"] as const;
export type FeedbackArea = (typeof FEEDBACK_AREAS)[number];

export interface FeedbackDeviceInfo {
  language: string;
  online: boolean;
  standalone: boolean;
  viewport: string;
  platform: string;
}

export interface FeedbackInput {
  type?: FeedbackType;
  area?: string | null;
  ayahRef?: string;
  translationName?: string;
  rating: number | null;
  message: string;
  email: string;
  locale: string;
  pagePath: string;
  deviceInfo?: FeedbackDeviceInfo | null;
}

export type FeedbackError = "contentRequired" | "emailRequired" | "emailInvalid" | "messageTooLong";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Validates feedback before sending. Email is optional for both guests and
 * signed-in users (matching the Noor Home feedback design), but must be a
 * valid email address if provided.
 */
export function validateFeedback(input: FeedbackInput): FeedbackError | null {
  const message = input.message.trim();

  if (message.length > MESSAGE_MAX_LENGTH) return "messageTooLong";
  if (input.rating === null && message.length === 0) return "contentRequired";

  const email = input.email.trim();
  if (email.length > 0 && (email.length > 254 || !EMAIL_PATTERN.test(email))) {
    return "emailInvalid";
  }

  return null;
}

export type SubmitResult = "sent" | "tooFast" | "failed";

/**
 * Stores one feedback row in Supabase (`public.feedback`).
 * Never sends recitation audio, reading history, or saved verses.
 */
export async function submitFeedback(
  supabase: SupabaseClient,
  input: FeedbackInput,
  userId: string | null,
): Promise<SubmitResult> {
  const message = input.message.trim();
  const email = input.email.trim();
  const ayahRef = input.ayahRef?.trim() ?? "";
  const translationName = input.translationName?.trim() ?? "";

  const { error } = await supabase.from("feedback").insert({
    user_id: userId,
    email: userId ? null : email.length > 0 ? email : null,
    feedback_type: input.type ?? null,
    area: input.area ? input.area.slice(0, 40) : null,
    ayah_ref: ayahRef.length > 0 ? ayahRef.slice(0, 32) : null,
    translation_name: translationName.length > 0 ? translationName.slice(0, 120) : null,
    rating: input.rating,
    message: message.length > 0 ? message : null,
    locale: input.locale.slice(0, 12),
    page_path: input.pagePath.slice(0, 200),
    device_info: input.deviceInfo ?? null,
  });

  if (!error) return "sent";
  // P0001 is raised by the database's one-per-minute spam brake.
  return error.code === "P0001" ? "tooFast" : "failed";
}
