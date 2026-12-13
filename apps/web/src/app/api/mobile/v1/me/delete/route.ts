import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
} from "@/lib/mobile/mobile-guard";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { supabaseConfig } from "@/lib/supabase/config";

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
