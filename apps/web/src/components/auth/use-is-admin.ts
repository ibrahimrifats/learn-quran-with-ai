"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

// One answer per signed-in user, kept for the page's lifetime: the menu can
// open many times without asking the server again.
const answers = new Map<string, boolean>();

/**
 * Whether the signed-in user is the admin. The browser asks /api/admin/me,
 * where the server validates the session with Supabase, instead of trusting
 * the role in its own copy of the session. A wrong or forged answer here
 * could at most show a menu link: the dashboard page checks again on the server.
 */
export function useIsAdmin(user: User | null): boolean {
  const [fetched, setFetched] = useState<{ userId: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!user || answers.has(user.id)) return;

    let isCancelled = false;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { isAdmin: false }))
      .then((body: { isAdmin?: boolean }) => {
        answers.set(user.id, body.isAdmin === true);
        if (!isCancelled) setFetched({ userId: user.id, isAdmin: body.isAdmin === true });
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [user]);

  if (!user) return false;
  return answers.get(user.id) ?? (fetched?.userId === user.id && fetched.isAdmin);
}
