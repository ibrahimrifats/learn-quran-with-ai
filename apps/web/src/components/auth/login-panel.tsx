"use client";

import { useSearchParams } from "next/navigation";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useUiText } from "@/i18n/ui-text/client";
import { withLocale } from "@/lib/locale-path";
import { safeReturnPath } from "@/lib/security/safe-return-path";

import { GoogleSignInButton } from "./google-sign-in-button";

/**
 * Reads ?next= (where to return after login) and ?error= (callback failed).
 * It reads the URL, so the page wraps it in <Suspense>: the rest of the
 * login page stays a static, instantly served shell.
 */
export function LoginPanel() {
  const text = useUiText();
  const locale = useCurrentLocale();
  const searchParams = useSearchParams();

  // Same-site paths only; the callback route checks this again on the server.
  const returnTo = safeReturnPath(searchParams.get("next")) ?? withLocale(locale, "/");

  return (
    <div className="flex flex-col gap-4">
      {searchParams.get("error") && (
        <p role="alert" className="rounded-xl border border-line-2 px-4 py-3 text-sm text-bad">
          {text.auth.error}
        </p>
      )}

      <GoogleSignInButton returnTo={returnTo} />
    </div>
  );
}
