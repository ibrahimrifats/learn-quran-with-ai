"use client";

import { useEffect } from "react";

import { reportError } from "@/lib/monitoring/browser-sentry";

/**
 * Last-resort screen when the root layout itself fails. It replaces the
 * whole document, so the language providers are gone: the text is plain
 * English, and it uses no app components that could fail again.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#000000", color: "#f5f5f7", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>Something went wrong</h1>
          <p style={{ opacity: 0.7, marginBottom: 20 }}>The error was reported. Please try again.</p>
          <button type="button" onClick={reset} style={{ padding: "10px 20px", borderRadius: 999, border: "1px solid #333", background: "transparent", color: "inherit", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
