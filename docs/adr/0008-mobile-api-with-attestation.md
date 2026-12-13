# 0008: Mobile API with App Attestation and Layered Rate Limits

- Status: accepted
- Date: 2026-12-13

## Context

Noor's native iOS (and future Android) apps need to sync signed-in reader data
(profile/onboarding answers, Ramadan plan, activity days), submit feedback,
discover downloadable offline packs, and delete accounts for App Store compliance.

Because Noor is source-available, any static header or embedded API key in the
mobile binary can be extracted and copied by bots (violating INVARIANT 5). At
the same time, native apps do not send browser `Origin` headers, so the existing
same-origin CSRF guard (`src/lib/security/api-guard.ts`) rejects native POST/PUT
requests with 403.

## Decision

Expose a dedicated `/api/mobile/v1/*` API surface exempt from the browser
`Origin` check and protected instead by:

1. **Two separate tokens:** a short-lived HS256 app token (`X-Noor-App-Token`,
   1 hour TTL) issued after Apple App Attest (iOS) or Play Integrity (Android),
   and the Supabase user JWT (`Authorization: Bearer`) on `me/*` routes.
2. **Vetted attestation verification:** delegate Apple App Attest CBOR, X.509
   certificate chain, `rpIdHash`, and assertion counter verification to
   `node-app-attest` rather than hand-rolling cryptography.
3. **Three layers of rate limiting:** Cloudflare at the edge, nginx
   (`limit_req zone=mobile`, 5 r/s burst 20) in front of Next.js, and
   fixed-window Postgres counters (`consume_rate_limit`) keyed by hashed IP,
   installation ID, and user ID.
4. **Static CDN for Quran content:** translations, word glosses, exported
   tafseer packs (`tafseer/{source}/{n}.json`), and audio remain public static
   files in the `quran` bucket so reading never depends on the dynamic API.

## Consequences

- **Easier:** genuine mobile installations can sync across devices and delete
  accounts safely; compromised installations can be revoked via
  `app_installations.revoked_at` without touching user accounts; Postgres
  `consume_rate_limit` can later be swapped to Redis behind the same signature.
- **Harder:** simulator and CI builds require `MOBILE_DEBUG_TOKENS` in
  non-production environments (strictly ignored when `NODE_ENV=production`);
  maintainers must configure `MOBILE_APP_TOKEN_SECRET` and the Apple Team ID
  in `app_clients`.
- **Ongoing:** keep `docs/api/mobile-contract.md` and
  `docs/mobile/local-db-schema.sql` synchronized with iOS and Android clients.

## Alternatives considered

- **Static app-ID header + rate limits:** trivially spoofed from the open-source
  repository; does not stop copied clients.
- **Embedded shared secret in the mobile binary:** extractable from the IPA/APK
  and violates INVARIANT 5.
- **Routing all mobile traffic directly to Supabase PostgREST:** cannot enforce
  App Attest verification, per-installation revocation, or custom rate-limit
  tiers before database queries run.
