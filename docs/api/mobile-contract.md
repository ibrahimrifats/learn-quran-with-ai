# Noor Data Contract v1 (for the iOS and Android apps)

Every endpoint the native apps use, in one place. The web repo owns this
contract: a format change lands here first, in the same pull request as the
web change (ADR 0008).

- **Apps:** `noor-quran-iOS-app` and `noor-quran-android-app`
- **Production origin:** `https://learnquranwithai.org`
- **Machine-readable parts:**
  - `docs/api/openapi.yaml`: the route handlers
  - `data/schemas/*.schema.json`: the static files
  - `data/contract/fixtures/`: real files both apps decode in their tests

## Rules

1. **Reading needs no account and no database.**
   - Quran text, translations, words, timings and audio are static files.
   - The apps cache them and work offline.
2. **Additive changes only.**
   - New optional fields and new files are fine.
   - Apps ignore unknown fields and treat missing optional fields as absent.
   - A breaking change gets a new path (`v2/…`, `app-config.v2.json`). It never edits a v1 file.
3. **Text is never changed in the app** (INVARIANTS #1).
   - Apps show Quran and translation text exactly as served.
   - Display cleanup lives in shared, tested code only.
4. **HTTPS only.**
   - Every URL in this contract is `https://`.
   - Apps refuse anything else, except the local web server in debug builds.
5. **Be polite to the servers.**
   - Send `If-None-Match` and `If-Modified-Since`.
   - Back off exponentially on 429 and 5xx: 1 s, then 2 s, then 4 s, then give up and show the cached copy.
   - Never retry more than 3 times.

## 1. App configuration (`app-config.json`)

`GET https://learnquranwithai.org/quran/app-config.json`
- Schema: `data/schemas/app-config.schema.json`
- Cache: 1 day

Read at launch. Keep the last good copy, and ship a bundled default for the
first launch with no network.

| Field | Use |
| --- | --- |
| `data.baseUrls[]` | Where static files live, tried in order: our own server first. `{supabaseStorage}` is only the backup, for files the server lacks; it is `{SUPABASE_URL}/storage/v1/object/public/quran`, built from the app's build config. It holds every file, all 77 translations included. The site itself holds only part of them. |
| `api.baseUrl` | Origin of the route handlers (section 3). |
| `audio.sources[]` | Ayah audio folders, tried in order (section 4). |
| `audio.startTimeoutMs` | When to try the next audio source. |
| `minAppVersion.ios/android` | Below this version, show "please update". Reading must still work. |
| `features.*` | Remote switches. A missing key means **on**. |

## 2. Static Quran data

`GET {base}/{path}`, where `{base}` is each `data.baseUrls[]` entry, tried in
order. Move to the next base on a network error, 404 or 5xx. Cache headers:
`max-age=86400` (site), long (Storage). The TypeScript shapes in
`apps/web/src/types/translation.ts` are the source of truth for the files
below.

| Path | Shape | Notes |
| --- | --- | --- |
| `surahs.json` | `{version:1, surahs:[{number, slug, nameTransliterated, nameTranslated, nameArabic, ayahCount, juz, revelationPlace}]}` | Schema `surah-index.schema.json`. Bundle it in the app. |
| `surah-names/{lang}.json` | `{"1":"…", …}` | Translated surah names. 13 languages. A missing file or key means use `nameTranslated`. |
| `manifest.json` | `{surahCount, translations:[{id, languageCode, publisher?, version?, sourceUrl, ayahCount}]}` | The 77 translations. `sourceUrl` is the credit link (show it). |
| `arabic/{n}.json` | `{surah, ayat:[{ayah, text}]}` | Uthmani text. Always used for recitation and search. |
| `arabic-indopak/{n}.json` | `{surah, ayat:[{ayah, words:[…]}]}` | IndoPak script. Words line up index for index with the Uthmani words. Display only. |
| `translations/{id}/{n}.json` | `{translationId, publisher?, version?, surah, ayat:[{ayah, text, footnotes?}]}` | `footnotes` is omitted when empty. Crediting it is a condition of use: see "Crediting a translation". |
| `words/manifest.json` | `{source, transliteration, glosses:[{languageCode,…}]}` | Word-by-word sources and their credit. |
| `words/transliteration/{n}.json` | `{surah, ayat:[{ayah, words:[…]}]}` | |
| `words/gloss/{lang}/{n}.json` | same | Only the languages in `words/manifest.json`. |
| `words/grammar/{n}.json` | `{surah, ayat:[{ayah, words:[[{root?, lemma?, stem}]]}]}` | One list of segments per word. |
| `timings/{n}.json` | `{reciter, source, ayat:{"1":[[startMs,endMs],…]}}` | Per-word times inside each ayah's own audio file (section 4). |
| `audio-sizes.json` | `{reciter, bytes:[…114]}` | Download size per surah, for the "≈ 120 MB" label. |
| `surah-info/{lang}/{n}.json` | schema `surah-info.schema.json` | Surah introductions. Storage only. |
| `mushaf/madani-604.json` | ayah → page | Page counts, and the first page of each juz and hizb. Bundle it in the app. |
| `mushaf/madani-604-lines.json` | `{edition, source, pages:[[line,…],…]}` | The lines of each printed page, for the page view. Bundle it in the app. A line is `[0, surah, ayah, word, surah, ayah, word]` (text from one word to another, both included; `word` counts from 1 in the ayah's `arabic/{n}.json` text split on spaces), `[1, surah]` (surah banner) or `[2, surah]` (basmala). Pages 3 to 604 have 15 lines. |
| `packs/index.v1.json`, `packs/**.zip` | §12 | One download per language. |
| `tafseer/{source}/{n}.json` | `{sourceId, surah, entries:[{ayahFrom, ayahTo, paragraphs[]}]}` | One surah, for reading before the pack is downloaded. |

`{n}` is the surah number, 1–114, with no padding. `{lang}` is a code from
`apps/web/src/config/languages.ts`.

### Crediting a translation

QuranEnc.com lets us show its translations on conditions. Every screen that
shows one follows them (all sources: `docs/content-sources.md`):

- One line where the text is, linked to `sourceUrl`:
  `Source: QuranEnc.com · {publisher} · v{version}` (`reader.translationCredit`).
  Files downloaded before this have no `publisher` or `version`: show the
  translation's name from its id, and no version.
- The text in full and unchanged. Where an ayah has `footnotes`, keep its
  `[1]` markers and offer the notes under it.
- Copied, shared, searched or card text may leave out the notes, and then the
  markers too. It keeps the credit line.

### Drawing the Arabic

Both apps bundle the same two OFL fonts: **Amiri Quran** for Uthmani text and
**Scheherazade New** for IndoPak text. Two characters in our data need help
before those fonts can draw them. These rules are for drawing only: never save,
copy, share or search the changed text.

- **Open tanween.** Our Uthmani text writes it with older codes. Swap them just
  before drawing: `U+0657` → `U+08F0`, `U+065E` → `U+08F1`, `U+0656` → `U+08F2`.
- **IndoPak words with private codes** (`U+E000`–`U+F8FF`) only work in one
  licensed font we do not ship. Draw the Uthmani word at the same index instead.

## 3. Route handlers (`{api.baseUrl}/api/…`)

The full spec is in `docs/api/openapi.yaml`. There is no authentication, and
all of them answer the same for everyone.

| Route | Returns | Errors |
| --- | --- | --- |
| `GET /api/tafseer/{lang}/{slug}` | `[{languageCode, sourceName, sourceDescription, paragraphs[], ayahFrom, ayahTo}]`: one entry per run of ayat that share a commentary | `400` bad lang or slug. An empty `[]` means "coming soon". |
| `GET /api/tafseer/{lang}/{slug}/{ayah}` | `{ayahNumber, languageCode, sourceName, sourceDescription, paragraphs[]}` | `400`, or `404` (cached 5 min). |
| `GET /api/tafseer/sources` | `[{id, name, languageCode, description, sourceUrl}]`: every tafseer to choose from, by language. Cached 5 min, so a new one appears without an app update. Unknown language codes can appear: show them. | `503`, never cached |
| `GET /api/tafseer/sources/{id}/{slug}` | the same list of ranges as `/api/tafseer/{lang}/{slug}`, from that source | `400`, `404` unknown source or surah, `503` |
| `GET /api/offline/{locale}` | `{surahs:[{number, slug, ayahCount, name}], tafseer:{bytes, languageCode} \| null}` | `400` |

Tafseer in the apps: show the list when the reader opens the tafseer screen,
remember the choice on the device, and offer it only with internet. Without
internet, a downloaded tafseer still opens. With no choice made, use the
reader's language as before.

`slug` comes from `surahs.json`. Paragraphs are plain text, so never render
them as HTML.

## 4. Recitation audio

- **URL:** `{source}/{SSS}{AAA}.mp3`, with surah and ayah each zero-padded to 3 digits. For example, `…/002255.mp3` is 2:255.
- **Sources:** `audio.sources[]` in order.
  1. EveryAyah (`https://everyayah.com/data/Alafasy_128kbps`) first.
  2. Our backup copy (`https://learnquranwithai.org/recitation/Alafasy_128kbps`), with the same layout.
- **Failover:** this is the same rule as the web's `apps/web/src/components/reader/audio/source-failover.ts`.
  - Move to the next source on a load error, or when playback has not started within `startTimeoutMs`.
  - Arm that timer only while a next source exists.
  - Never fail over because the OS refused playback (audio focus or interruption). That is not a source fault.
- **Downloaded audio** (`Offline` feature) plays from disk first.
- **Word highlight:** `timings/{n}.json` gives `[startMs, endMs]` per word, relative to the start of that ayah's MP3.
  - They come from quran.com's recording of the same reciter, and differ from EveryAyah's files by ≤ 65 ms.
- **Credit:** show "Recitation: Mishary Rashid Alafasy (EveryAyah.com)", using the `reciterCredit` UI string.

## 5. UI text (56 languages)

- **The source** is `apps/web/src/i18n/messages/{code}.json`. Edit `en.json` first (INVARIANTS #10).
- **Export to the apps:** run `pnpm data:mobile-strings --ios <dir> --android <dir>` from `apps/web`.
  - iOS gets `{code}.lproj/Noor.strings`, `Noor.stringsdict` and `L10nKeys.swift`.
  - Android gets `values*/strings.xml`.
  - The generated files are committed in each app repo and never edited by hand.
- **Keys:**
  - Nested keys are flattened: `home.continueReading`. On Android that is `R.string.home_continueReading`.
  - Arrays use their index: `faq.items.0.q`.
- **Placeholders:**
  - `{name}` becomes a positional argument, numbered by its order in `en.json`.
  - The plural `{count}` is an integer. Every other argument is a string, already formatted for the locale.
- **Missing keys:** a translation without a key falls back to English.
- **Runtime copy:** the Supabase table `ui_messages` holds the same JSON at runtime. Apps don't need it today.

## 6. Accounts and user data (Supabase)

- **Client:** the official Supabase SDK, `supabase-swift` or `supabase-kt`.
- **Configuration:** `SUPABASE_URL` and the publishable (anon) key come from the app's git-ignored build config.
  - The publishable key is public by design.
  - Row-level security protects every table (INVARIANTS #5).
- **Never put the secret key in an app.**

**Sign-in:** Google through Supabase Auth with PKCE.
- Open it in the system browser: `ASWebAuthenticationSession` on iOS, Custom Tabs on Android. Never a WebView.
- The redirect is the app's own scheme (`com.learnquranwithai.noor://auth-callback`), registered in Supabase → Auth → URL configuration.
- Keep the session in Keychain (iOS) or Keystore-encrypted storage (Android).

| Table / RPC | App access | Notes |
| --- | --- | --- |
| `profiles` | select own row; update `gender`, `country_code`, `details_prompted_at` | A trigger creates the row on the first sign-in. |
| `rpc touch_last_seen()` | call at most once per 5 min while open | Also records today in `user_activity_days`. |
| `ramadan_plans` | select / upsert / delete own row | Sync rules as in `apps/web/src/lib/ramadan/ramadan-sync.ts`: push at most once a day when the hash changed, merge `completed_ranges` by union. |
| `feedback` | insert only (anon or signed in) | Rate-limited by a trigger. Columns: `rating`, `message` (≤ 1000), `locale`, `page_path`, `feedback_type`, `area`, `ayah_ref`, `translation_name`, `device_info`. |
| `surahs`, `surah_names`, `translations`, `languages`, `ui_messages` | read | Mirrors of the static files. Prefer the static files. |
| `user_onboarding`, `rpc sync_reading`, `rpc get_dashboard`, invite RPCs | see §9 | Onboarding answers, My dashboard and invite points. |

**Stays on the device and is never uploaded:**
- bookmarks
- last read position
- settings
- recitation audio
- the onboarding first name and greeting
- reading activity of a reader who is **not** signed in

This follows INVARIANTS #4. Syncing anything else first needs a new
migration here and an update to the privacy page.

## 7. On-device recitation AI

Quran Lab TajweedFormer native SDKs: Android `ai.quranlab:tajweedformer`,
Apple `TajweedFormer`.
- Each app has its own key, bound to `com.noor.quran`, with attestation.
- The model downloads from Quran Lab, so never bundle or re-host it.
- Follow `.agents/skills/quranlab-sdk/SKILL.md` in the app repo, including the engine rules for any feedback shown.

## 8. Changing this contract

1. Change the web code and the files.
2. Run `pnpm data:mobile-contract` to refresh `surahs.json` and the fixtures.
3. Update this page, `openapi.yaml` and the schema.
4. Run `make check`. `scripts/mobile-contract.test.ts` fails if the fixtures are stale.
5. In each app repo, run `make contract` to copy the fixtures. A breaking change then shows up as a failing decoder test.


## 9. Sync and invites (signed-in readers)

Migration `apps/web/supabase/migrations/20261211000000_account_sync_and_referrals.sql`.
It is tested against Postgres in `apps/web/supabase/tests/`. The fixtures
are in `data/contract/account/`. Every RPC below is
`supabase.rpc(name, args)` with the publishable key and the reader's session.

### 9.1 Onboarding answers: table `user_onboarding`

- Upsert your own row on `user_id`: `goals[]`, `arabic_level`, `daily_minutes`, `ui_language`, `arabic_script` (`uthmani`|`indopak`), `completed_at` and `client_updated_at`. Fixture: `onboarding.row.json`.
- **Never send the first name or greeting.** They stay on the device.
- Country stays in `profiles.country_code` (§6).
- **The native apps use `me/profile` (§11.2) instead of this table**, which holds the same answers and more. One store, one merge rule.
- **Newest `client_updated_at` wins.** A trigger skips older writes, so send the time the reader changed the answer, not the time of the request.
- On sign-in, select the row. If it exists, skip the onboarding questions it already answers.

### 9.2 My dashboard: `sync_reading` and `get_dashboard`

**Ayah index.** `index = offset[surah] + ayah - 1`, so `0..6235`.
- Build `offset` from `surahs.json` (`ayahCount` in order).
- Fixture: `ayah-index-vectors.json`. Both apps must pass these vectors.

**`sync_reading(p_days, p_goal_min)`.** Fixtures: `sync-reading.request.json` and `.response.json`.
- **Send STATE, not deltas:** the day's total seconds and every ayah seen that day so far. The server merges with maximum and set union, so a retry or a second device never counts twice.
- **Which days:** at most 3 (today and the 2 days before), each a *local* calendar day.
  - The server ignores days outside `[UTC today − 2, UTC today + 1]`.
  - Send `ayah` only for days the device still knows the ids. Other days send counts only.
- **`p_goal_min`:** one of 5, 10, 15 or 30, or null to keep the current goal.
- **When to send:** at most every 5 minutes while something changed, and when the app goes to the background.
  - The server answers `throttled` (and writes nothing) to calls less than 20 s apart. Nothing is lost: send the same state later.
- **Points:** 10 per distinct ayah per local day, up to 1,000 ayat a day. `newlyRewarded` is how many were new in this call.
- **Errors:**
  - `42501`: not signed in.
  - `22023`: bad input, such as an index outside `0..6235` or more than 3 days.
  - Don't retry these.

**`get_dashboard()`.** Fixture: `dashboard.response.json`. One call returns:
- the last 371 days
- lifetime totals
- the goal
- `points {own, invites, total}`
- `invite {code, clicks, installs, joined, friendsAyat, networkJoined, networkAyat}` (`joined` and `friendsAyat` are direct friends only; `networkJoined` and `networkAyat` cover the full non-voided chain below the reader as counts only — never names or ids)

Call it after sign-in on a new device and merge each day by maximum, so local numbers never shrink.

### 9.3 Invites

The link is `{api.baseUrl}/i/{code}`. The code is 8 characters from
`abcdefghjkmnpqrstuvwxyz23456789`. Lower-case it and accept a pasted full link.

| RPC | Who | Returns | Notes |
| --- | --- | --- | --- |
| `get_or_create_invite_code()` | signed in | `{code}` | The same code forever. Build the link yourself. |
| `claim_invite(p_code, p_platform)` | signed in | `{status}` | Statuses: `claimed`, `already`, `invalid`, `own_code`, `too_late`. Call it right after the **first** sign-in. Only accounts ≤ 7 days old can claim. Every status is final: forget the stored code after any answer. Fixture: `claim-invite.response.json`. |
| `get_invited_friends(p_limit, p_before)` | signed in | `[{firstName, joinedAt, ayat, points}]` | Newest first, ≤ 50. Pass the last `joinedAt` as `p_before` for the next page. Fixture: `invited-friends.response.json`. |
| `get_invite(p_code)` | anyone | `{valid, inviterFirstName?}` | For an "X invited you" screen. Fixture: `invite-info.response.json`. |
| `record_invite_click(p_code, p_platform)` | anyone | nothing | The web invite page calls this. Apps don't need it. |
| `record_invite_install(p_code, p_install_id)` | anyone | nothing | Android only: see below. |

Points: 100 to every non-voided inviter above a reader when they join, and 10
to the reader **and** to every non-voided inviter above them for each ayah the
reader is rewarded for (same rates at every level, with no depth limit; people
further down the chain are counts only, never names or ids). `claim_invite`
refuses cycles with `invalid`. Clicks and installs earn nothing.

**How the code reaches the app.** No fingerprinting and no IP matching (INVARIANTS #4).

- **Android:**
  1. On first launch, read the Play Install Referrer (`com.android.installreferrer`). The invite page sends `referrer=code=<code>`.
  2. Store the code.
  3. Call `record_invite_install(code, installId)` once, with a random UUID kept for this install.
  4. Claim at the first sign-in.
  5. An App Link to `/i/{code}` opens the app directly when it is already installed. This needs `assetlinks.json`: still to do.
- **iOS:** the App Store passes nothing through.
  - If the app is installed, the Universal Link `/i/{code}` opens it with the code. The web serves `/.well-known/apple-app-site-association` once `APPLE_TEAM_ID` is set. The app fills the code in; the reader applies it after seeing the claim text below.
  - If not, onboarding asks "Have an invite code?" with a **Paste** button. iOS shows its own paste prompt. The invite page shows the code with a Copy button.
- **Claim screen text:** before the sign-in that claims, show the UI string `invite.consent`/`invite.consentNamed`. The friend must know the inviter will see their first name and ayat count.
- **Wording:** call them "points", never "hasanat" or a reward from Allah. They can't be bought, sold or exchanged.

## 10. Media for verse cards and reels

Everything an app needs to make a verse card or a reel, by language.
Nothing here needs an account.

| What | Where | Per language |
| --- | --- | --- |
| Images (backgrounds, grain overlay, logos) | `media.json` (§2 bases), then `{api.baseUrl}{path}` | no |
| Arabic text (exact, never edited) | `arabic/{n}.json`, `arabic-indopak/{n}.json` | no |
| Translation under the ayah | `translations/{id}/{n}.json`. Choose `id` from `manifest.json` by `languageCode`, and show `sourceUrl` as credit. | yes, 77 |
| Word-by-word meaning | `words/gloss/{lang}/{n}.json` | yes |
| Tafseer | `GET /api/tafseer/{lang}/{slug}[/{ayah}]` (§3) | yes |
| Ayah audio | `audio.sources[]` + `/{SSS}{AAA}.mp3` (§4) | no |
| Word timings, for word-by-word highlight in a reel | `timings/{n}.json` (§2) | no |
| UI text (buttons, captions) | §5 export | yes, 56 |

**`media.json`.** Fixture: `fixtures/media.json`.
- It is `{version: 1, images: [{id, path, use, tone, width, height, bytes}]}`.
- **`use`:**
  - `background`: 1440 × 2560, crop to 9:16, 4:5 or 1:1.
  - `overlay`: tile the 256 px grain with blend mode overlay, about 18% opacity.
  - `logo`
- **`tone`:** `light` or `dark`. Put dark text on light images, and the reverse.
- **Paths:** resolve each `path` against `api.baseUrl`.
- **Caching:** cache images by `id`, and download again only when `bytes` changes.
- **New images:** a new entry is additive (rule 2). Removing one needs `version: 2`.

**Rules for reels** (as for the web's verse cards):
- The Arabic comes from the files above, never typed (INVARIANTS #1).
- Show the translation credit and the reciter credit (`reciterCredit`).
- Render on the device. No upload is needed.

---

## 11. Attested Mobile API (`/api/mobile/v1`)

Every endpoint, header, error code, rate limit, pack format, and sync merge rule
shared by Noor's iOS (`com.learnquranwithai.noor`) and Android
(`com.learnquranwithai.noor`) apps.

Static Quran data (Arabic text, translations, word glosses, tafseer packs, audio)
remains public on the CDN / Supabase Storage (`quran` bucket). Only dynamic
writes, sync, config, and pack discovery go through `/api/mobile/v1/*`.

### 11.1 Headers & Authentication

Two separate tokens answer two separate questions:

| Header | Purpose | Required on |
| --- | --- | --- |
| `X-Noor-App-Token` | Short-lived HS256 JWT (1 hour) proving the request comes from an attested Noor installation (`iss: "noor-mobile"`). | All `/api/mobile/v1/*` routes except `attest/challenge`, `attest/register`, `attest/refresh`. |
| `Authorization: Bearer <jwt>` | Supabase user access token identifying the signed-in reader. | Required on `me/*`; optional on `feedback`. |

- Every response includes `Cache-Control: private, no-store`.
- JSON request bodies are capped at **64 KB** (`413 Payload Too Large` above that).
- `/api/mobile/v1/*` is exempt from the browser `Origin` check in `api-guard.ts`;
  `mobile-guard.ts` authenticates and rate-limits every request instead.
- In non-production environments only, `MOBILE_DEBUG_TOKENS` allows simulator/CI
  testing. Debug tokens are always rejected when `NODE_ENV=production`.

### 11.2 Endpoints

#### Attestation

- **`GET /api/mobile/v1/attest/challenge?clientId=noor-ios&purpose=register|refresh`**
  - Returns `200 { "nonce": "<base64url>", "expiresAt": "<ISO-8601>" }`.
  - Nonce is single-use and valid for 5 minutes.
- **`POST /api/mobile/v1/attest/register`**
  - iOS body: `{ "clientId": "noor-ios", "keyId": "<base64>", "attestation": "<base64>", "challenge": "<nonce>", "appVersion"?: "1.0.0" }`
  - Dev-only debug body: `{ "clientId": "noor-ios", "debugToken": "<token>", "appVersion"?: "1.0.0" }`
  - Verifies Apple App Attest certificate chain, `rpIdHash = sha256(teamId + "." + bundleId)`, and challenge nonce.
  - Returns `200 { "installationId": "<uuid>", "appToken": "<jwt>", "expiresAt": "<ISO>", "expiresIn": 3600 }`.
- **`POST /api/mobile/v1/attest/refresh`**
  - iOS body: `{ "clientId": "noor-ios", "installationId": "<uuid>", "challenge": "<nonce>", "assertion": "<base64>", "appVersion"?: "1.0.0" }`
  - Verifies ECDSA assertion over `challenge` and enforces monotonic `sign_count > stored`.
  - Returns `200 { "installationId": "<uuid>", "appToken": "<jwt>", "expiresAt": "<ISO>", "expiresIn": 3600 }`.

- **Android** (Play Integrity plus a device key)
  - Make a P-256 key in the Android Keystore. `publicKey` is its SPKI, Base64.
  - Register: `{ "clientId": "noor-android", "integrityToken", "publicKey", "challenge", "appVersion"? }`. Request the token (classic API) with nonce `base64url(sha256(challenge + "." + publicKey))`, no padding.
  - Refresh: `{ "clientId": "noor-android", "installationId", "challenge", "signature", "appVersion"? }`, where `signature` is Base64 `SHA256withECDSA` over the challenge. Google is asked once per install, not every hour.
  - Stays off until `app_clients.enabled` is true, `android_cert_sha256` is set and `GOOGLE_PLAY_INTEGRITY_CREDENTIALS` exists.

#### Public App Metadata & Feedback (App Token Required)

- **`GET /api/mobile/v1/config`**
  - Returns `{ "minVersion": string | null, "dataBaseUrl": string, "audioBaseUrl": string, "audioFallbackUrl": string | null, "syncIntervalSeconds": 900, "maxActivityBatchSize": 100 }`.
- **`GET /api/mobile/v1/packs`**
  - Returns `{ "dataBaseUrl": string, "audioBaseUrl": string, "packs": MobilePack[] }` (or `503 packs_unavailable` if all manifests fail).
  - Each `MobilePack`:
    ```json
    {
      "id": "tafseer:bn_ibn_kathir",
      "kind": "translation | gloss | tafseer | audio",
      "language": "bn",
      "name": "Tafsir Ibn Kathir",
      "author": null,
      "version": "2026-12-13",
      "bytes": 12345678,
      "fileCount": 114,
      "urlTemplate": "https://.../tafseer/bn_ibn_kathir/{surah}.json",
      "surahBytes": [748360]
    }
    ```
  - URL templates:
    - `translation`: `{dataBaseUrl}/translations/{id}/{surah}.json` (1..114)
    - `gloss`: `{dataBaseUrl}/words/gloss/{lang}/{surah}.json` (1..114)
    - `tafseer`: `{dataBaseUrl}/tafseer/{source}/{surah}.json` (1..114)
    - `audio`: `{audioBaseUrl}/{surah3}{ayah3}.mp3` (zero-padded 3-digit surah & ayah)
- **`POST /api/mobile/v1/feedback`** (optional user Bearer token)
  - Body: `{ "type"?: "bug"|"idea"|"content"|"praise", "area"?: string, "ayahRef"?: string, "translationName"?: string, "rating": 1..5 | null, "message": string, "email": string, "locale": string, "pagePath": string, "deviceInfo"?: object }`
  - Returns `201 { "ok": true }`.

#### Guest invites (App Token; `merge` also needs `Authorization: Bearer`)

A reader who has not signed in is known only by the installation in the app
token. Never send an installation ID in the body.

| Route | Returns | Notes |
| --- | --- | --- |
| `POST invite/code` | `{code}` | The guest's own code, the same one forever. |
| `POST invite/claim` `{code}` | `{status}` | `pending`, `already`, `invalid`, `own_code`. Accepts a pasted link. One claim per installation. No points yet. |
| `POST invite/merge` | `{code, claim}` | Right after **every** sign-in; safe to repeat. `code` is the account's one permanent code (null: call `get_or_create_invite_code`). `claim` is a `claim_invite` status (§9.3), or null when nothing was waiting. |

- The first account to sign in on the phone inherits the guest's code. If that account already had one, it keeps its own and the guest's code still leads to it.
- If the inviter is still a guest, the friend is told `claimed`, and the inviter's points start when the inviter signs in.
- Rates are those of §9.3.

#### Signed-In Sync & Account (`X-Noor-App-Token` + `Authorization: Bearer`)

Bookmarks, likes, and reel saves stay local on the device and are never sent to the server.

- **`GET /api/mobile/v1/me/profile`** → `200 { "profile": ProfileSnapshot }`
- **`PUT /api/mobile/v1/me/profile`**
  - Body: onboarding fields (`country_code`, `app_language`, `goals`, `arabic_level`, `daily_minutes`, `reading_style`, `translation_id`, `show_word_by_word`, `show_transliteration`, `daily_reminder_at` (`HH:MM`, local), `verse_of_day_on`, `night_surahs_on`, `onboarding_completed_at`, `details_prompted_at`) + required `updated_at` (ISO-8601).
  - Returns `200 { "profile": ProfileSnapshot, "updated": boolean }`.
  - A field left out keeps its stored value; `null` clears it.
  - **Never send `first_name`, or a `gender` taken from the greeting.** The privacy policy promises both stay on the phone. `country_code` is the reader's own choice, not the device region.
- **`GET /api/mobile/v1/me/activity?since=YYYY-MM-DD`** → `200 { "days": ActivityDay[] }` (capped at 366 rows)
- **`POST /api/mobile/v1/me/activity`**
  - Body: `{ "days": [{ "day": "YYYY-MM-DD", "minutes": 0..1440, "ayat_read": 0..10000, "practice_sessions": 0..1000, "updated_at"?: "<ISO>" }] }` (1..100 items).
  - Returns `200 { "days": ActivityDay[] }`.
- **`GET /api/mobile/v1/me/ramadan`** → `200 { "plan": RamadanPlanRow | null }`
- **`PUT /api/mobile/v1/me/ramadan`**
  - Body: full Ramadan plan payload with `completed_ranges` and `plan_updated_at`.
  - **Send back the plan fields you do not show** (`fixed_daily`, `skipped_pages`, `skip_dates`, `skip_weekdays`, session times) as you received them: the newest plan replaces them all.
  - `completed_ranges`: pages read in full. The second khatm goes on from page 605, the third from 1209, up to 6040.
  - `completed_ayahs` (optional): `[[khatm, from, to], …]` with ayah indexes from §9.2, for progress within a page. The server merges by union.
- **`DELETE /api/mobile/v1/me/ramadan`** → `200 { "plan": null }`. For "start again": progress only ever grows by union, so an old plan must be removed first.
  - Returns `200 { "plan": RamadanPlanRow }`.
- **`rpc delete_my_history()`** (Supabase, the reader's own JWT, no app token)
  - "Delete profile": erases Ramadan plan, reading days, activity days, stats, onboarding and profile answers, and signs out every device. Keeps the auth user, name, photo, invite code and referrals.
  - Repeating it is safe. After success the app clears the same history on the phone.
- **`POST /api/mobile/v1/me/delete`**
  - Body (optional): `{ "apple_authorization_code"?: string }` (1..1024 characters). `{}` or an empty body works as before (Android and non-Apple accounts).
  - When `apple_authorization_code` is sent, the server exchanges it and revokes the Apple token before calling `public.delete_my_account()` under the user's own JWT. If Apple revocation fails, the server logs a warning without details and still deletes the account.
  - Deletes profile, activity days, Ramadan plan, and auth user.
  - Returns `200 { "deleted": true }`.

### 11.3 Merge Rules (Deterministic & Idempotent)

| Resource | Rule |
| --- | --- |
| Profile | Last-write-wins on `updated_at` (future skew clamped to +5 min) with optimistic concurrency check. Equal or older timestamps leave the server unchanged. |
| Activity day | Atomic Postgres `GREATEST(server, incoming)` for `minutes`, `ayat_read`, and `practice_sessions` keyed by `(user_id, day)`. |
| Ramadan plan | Reuses `lib/ramadan/ramadan-sync.ts`: newest `plan_updated_at` (future skew clamped to +5 min) wins plan settings; `completed_ranges` merge by interval union with optimistic concurrency check. |

### 11.4 Rate Limits

Enforced in three layers:
1. **Cloudflare** WAF / volumetric protection on `/api/mobile/v1/attest/*`.
2. **nginx** `limit_req zone=mobile` at `5 r/s`, `burst=20` per IP on `/api/mobile/`.
3. **App layer** (`consume_rate_limit` RPC in Postgres, keyed by hashed IP, installation ID, and user ID; scaled by `app_clients.rate_tier`: `strict` = 0.5×, `standard` = 1×, `relaxed` = 2×):

| Group | Window | Per IP | Per Installation | Per User |
| --- | --- | --- | --- | --- |
| `attest` | 15 min | 20 | — | — |
| `read` (`config`, `packs`) | 1 min | 120 | 60 | 60 |
| `sync` (`me/profile`, `me/activity`, `me/ramadan`) | 1 min | 60 | 30 | 30 |
| `feedback` | 1 hour | 10 | 5 | 5 |
| `delete` (`me/delete`) | 1 hour | 5 | 3 | 3 |
| `invite` (`invite/*`) | 1 hour | 120 | 20 | 20 |

### 11.5 Error Codes

All errors return `{ "error": "<code>" }` with `Cache-Control: private, no-store`:

- `400`: `invalid_json`, `validation_error`, `invalid_purpose`, `unknown_client`, `invalid_since_date`, feedback validation errors
- `401`: `missing_app_token`, `invalid_app_token`, `installation_revoked`, `missing_user_token`, `invalid_user_token`, `invalid_or_expired_challenge`, `attestation_failed`, `assertion_failed`, `assertion_replay`
- `403`: `client_disabled`
- `404`: `profile_not_found`
- `409`: `installation_already_registered`, `profile_conflict`, `ramadan_conflict`
- `413`: `payload_too_large`
- `429`: `rate_limited` (always includes `Retry-After` in seconds, capped at `3600`)
- `503`: `mobile_api_not_configured`, `mobile_token_not_configured`, `apple_team_id_not_configured`, `rate_limit_unavailable`, `packs_unavailable`, `play_integrity_not_configured`, `play_integrity_unavailable`

## 12. Language packs (zip)

One file per translation, word-by-word language or tafseer, from our own
server. No account, no app token, no database. This replaces 114 separate
downloads; `GET /api/mobile/v1/packs` stays for app versions that use it, and
for audio.

- **Index:** `GET {base}/packs/index.v1.json`, cached 1 hour. Fixture: `data/contract/packs/index.v1.json`.
  - `{version: 1, packs: [{id, kind, language, name, author, sourceUrl, version, fileCount, zipBytes, unpackedBytes, sha256, path}]}`
  - `id` is the same as in `/packs`: `translation:{id}`, `gloss:{lang}`, `tafseer:{source}`.
- **Download:** `GET {base}/{path}`. The version is in the name, so a file never changes: cached for a year, and `Range` requests resume it.
- **Contents:** 114 files at the paths of §2, such as `translations/bengali_rwwad/1.json`. Unpacked, they are the same files the app reads one by one.

**Installing one, in this order:**
1. Check the free space against `unpackedBytes`.
2. Download to a temporary file; resume it if interrupted.
3. Check the size and `sha256`. On a mismatch delete it and start over, once.
4. Unpack into a new temporary folder. Refuse an entry whose path is absolute, has `..`, or is not one of the 114 expected; stop once more than `unpackedBytes` has come out.
5. Move the folder into place in one step, then remember the installed `version`.

Until step 5 the reader keeps what they had. A different `version` in the
index means the text was corrected: offer or make the update on Wi-Fi.

**Publishing:** `deploy/build-quran-packs.sh` on the server, after
`deploy/download-quran-data.sh`.
