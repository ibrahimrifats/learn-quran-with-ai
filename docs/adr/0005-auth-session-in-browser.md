# 0005: Supabase auth with the session read in the browser

- Status: accepted
- Date: 2026-12-02

## Context
One-click Google sign-in, without making pages dynamic for signed-in users.

## Decision
- Supabase Auth (Google OAuth with PKCE).
- Only the OAuth callback route reads cookies on the server. The header's account button reads the session in the browser.
- Profiles are created by a database trigger.
- Column privileges limit what users can change.

## Consequences
- Pages stay cached for everyone.
- Signed-in UI appears after hydration (a fixed-size button, so no layout shift).
- Future per-user pages (bookmarks) need dynamic routes or client data.

## Alternatives considered
- Reading the session in server components: personalised HTML, but uncacheable pages.
