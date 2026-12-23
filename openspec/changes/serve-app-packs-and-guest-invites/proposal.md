## Why

The phone apps downloaded a language as 114 files, from Supabase first. The
word-by-word files (except English) and every tafseer pack were on neither
host, so those downloads failed. The apps also had no data for a real mushaf
page, a guest could not own or use an invite code, and the mobile API
rejected the second khatm of a Ramadan plan.

GitHub issue: _to be created by the maintainer_.

Maintainer decisions (2026-12-22): packs come from our own server as zips;
the page view uses one font with the real 604-page line breaks; a guest's
invite is stored at once but earns points only after sign-in; onboarding
answers and the Ramadan plan are stored only for signed-in readers.

**Goals (measurable):**

1. One request per language, no Supabase request: about 0.5 MB for a translation or word-by-word language.
2. Every one of the 77,430 words has its page and line, checked against our own text.
3. A guest's code is never lost or paid twice (SQL tests).
4. `/api/offline/{locale}` makes at most 2 tafseer queries (was up to 228).

## What changes

| Area | Change |
| --- | --- |
| Data | `pnpm data:packs`, `pnpm data:mushaf-lines`, contract §2 and §12 |
| Deploy | `build-quran-packs.sh`, `nginx/quran-packs-*.conf`; word-by-word files downloaded with the translations |
| Database | `20261222000000_guest_referrals.sql`, `20261222000001_profile_choices_and_ramadan_ayahs.sql` |
| Mobile API | `invite/code`, `invite/claim`, `invite/merge`; `DELETE me/ramadan`; Play Integrity with a device key; `/.well-known/apple-app-site-association` |
| Fixes | Session renewed in the proxy for the admin page (Sentry WEB-16); tafseer N+1 (WEB-10); no Sentry reports from `pnpm dev` |
| Privacy | Guest codes and the new answers described on both privacy pages |

## Not in this change

The web keeps reading its data as before.
