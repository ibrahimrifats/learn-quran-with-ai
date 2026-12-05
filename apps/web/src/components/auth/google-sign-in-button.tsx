"use client";

import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useUiText } from "@/i18n/ui-text/client";
import { isBrowserSupabaseConfigured, loadBrowserSupabase } from "@/lib/supabase/browser";

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

/**
 * Starts Google sign-in. The browser leaves for Google, then comes back to
 * /api/auth/callback, which creates the session and returns to `returnTo`.
 */
export function GoogleSignInButton({ returnTo }: { returnTo: string }) {
  const text = useUiText();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const handleClick = async () => {
    setIsRedirecting(true);
    setHasFailed(false);

    const supabase = await loadBrowserSupabase();
    if (!supabase) {
      setIsRedirecting(false);
      setHasFailed(true);
      return;
    }

    const callbackUrl = new URL("/api/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", returnTo);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl.toString() },
    });

    // On success the page is already navigating away, so only errors land here.
    if (error) {
      setIsRedirecting(false);
      setHasFailed(true);
    }
  };

  if (!isBrowserSupabaseConfigured) {
    return <p className="text-sm text-muted">{text.auth.notConfigured}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        size="large"
        onClick={handleClick}
        disabled={isRedirecting}
        className="w-full bg-white text-[#1f1f1f] hover:bg-white/90"
      >
        {isRedirecting ? (
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
        ) : (
          <GoogleMark />
        )}
        {isRedirecting ? text.auth.redirecting : text.auth.google}
      </Button>

      {hasFailed && (
        <p role="alert" className="text-sm text-bad">
          {text.auth.error}
        </p>
      )}
    </div>
  );
}
