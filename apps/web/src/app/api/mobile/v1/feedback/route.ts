import type { NextRequest } from "next/server";
import { z } from "zod";

import {
  FEEDBACK_TYPES,
  MESSAGE_MAX_LENGTH,
  submitFeedback,
  validateFeedback,
} from "@/lib/feedback/feedback-api";
import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
  readMobileJsonBody,
} from "@/lib/mobile/mobile-guard";
import { getAdminSupabase } from "@/lib/supabase/admin";

const mobileFeedbackSchema = z.object({
  type: z.enum(FEEDBACK_TYPES).optional(),
  area: z.string().max(40).nullable().optional(),
  ayahRef: z.string().max(32).optional(),
  translationName: z.string().max(120).optional(),
  rating: z.number().int().min(1).max(5).nullable().default(null),
  message: z.string().max(MESSAGE_MAX_LENGTH).default(""),
  email: z.string().max(254).default(""),
  locale: z.string().max(12).default("en"),
  pagePath: z.string().max(200).default("/mobile"),
  deviceInfo: z
    .object({
      language: z.string().max(32),
      online: z.boolean(),
      standalone: z.boolean(),
      viewport: z.string().max(64),
      platform: z.string().max(64),
    })
    .nullable()
    .optional(),
});

export async function POST(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "feedback",
    requireAppToken: true,
    userAuth: "optional",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const parsed = await readMobileJsonBody(request, mobileFeedbackSchema);
  if (!parsed.ok) return parsed.response;

  const validationError = validateFeedback(parsed.data);
  if (validationError) {
    return mobileError(400, validationError);
  }

  const result = await submitFeedback(admin, parsed.data, guard.context.userId);
  if (result === "tooFast") {
    return mobileError(429, "rate_limited", { "Retry-After": "60" });
  }
  if (result === "failed") {
    return mobileError(500, "feedback_failed");
  }

  return mobileJson({ ok: true }, 201);
}
