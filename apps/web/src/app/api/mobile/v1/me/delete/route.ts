import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { z } from "zod";

import { revokeAppleAuthorization } from "@/lib/mobile/apple-token";
import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
  readMobileJsonBody,
} from "@/lib/mobile/mobile-guard";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { supabaseConfig } from "@/lib/supabase/config";

const deleteAccountBodySchema = z.object({
  apple_authorization_code: z.string().min(1).max(1024).optional(),
});

export async function POST(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin || !supabaseConfig.url || !supabaseConfig.publishableKey) {
    return mobileError(503, "mobile_api_not_configured");
  }

  const guard = await guardMobileRequest(request, {
    group: "delete",
    requireAppToken: true,
    userAuth: "required",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  let appleAuthorizationCode: string | undefined;
  if (request.body !== null) {
    const contentLengthHeader = request.headers.get("content-length");
    const declaredLength = Number(contentLengthHeader ?? "0");
    if (contentLengthHeader?.trim() === "0") {
      // Empty body from older apps and Android.
    } else if (Number.isFinite(declaredLength) && declaredLength > 64 * 1024) {
      const oversized = await readMobileJsonBody(request, deleteAccountBodySchema);
      if (!oversized.ok) return oversized.response;
    } else {
      const rawText = await request.clone().text();
      if (rawText.trim().length > 0) {
        const parsed = await readMobileJsonBody(request, deleteAccountBodySchema);
        if (!parsed.ok) return parsed.response;
        appleAuthorizationCode = parsed.data.apple_authorization_code;
      }
    }
  }

  if (appleAuthorizationCode) {
    const revoked = await revokeAppleAuthorization(appleAuthorizationCode);
    if (!revoked) {
      console.warn("mobile/me/delete: apple token revocation failed");
    }
  }

  // Call delete_my_account() with the caller's own verified JWT so Postgres
  // enforces `auth.uid()` and can never delete another user's rows.
  const userClient = createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${guard.context.userJwt!}`,
      },
    },
  });

  const { error } = await userClient.rpc("delete_my_account");
  if (error) {
    return mobileError(500, "account_delete_failed");
  }

  return mobileJson({ deleted: true });
}
