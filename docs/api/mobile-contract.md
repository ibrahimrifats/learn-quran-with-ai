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
| `data.baseUrls[]` | Where static files live, tried in order. `{supabaseStorage}` is `{SUPABASE_URL}/storage/v1/object/public/quran`, built from the app's build config. It holds every file, all 77 translations included. The site itself holds only part of them. |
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
| `manifest.json` | `{surahCount, translations:[{id, languageCode, sourceUrl, ayahCount}]}` | The 77 translations. `sourceUrl` is the credit link (show it). |
| `arabic/{n}.json` | `{surah, ayat:[{ayah, text}]}` | Uthmani text. Always used for recitation and search. |
| `arabic-indopak/{n}.json` | `{surah, ayat:[{ayah, words:[…]}]}` | IndoPak script. Words line up index for index with the Uthmani words. Display only. |
| `translations/{id}/{n}.json` | `{translationId, surah, ayat:[{ayah, text, footnotes?}]}` | `footnotes` is omitted when empty. |
| `words/manifest.json` | `{source, transliteration, glosses:[{languageCode,…}]}` | Word-by-word sources and their credit. |
| `words/transliteration/{n}.json` | `{surah, ayat:[{ayah, words:[…]}]}` | |
| `words/gloss/{lang}/{n}.json` | same | Only the languages in `words/manifest.json`. |
| `words/grammar/{n}.json` | `{surah, ayat:[{ayah, words:[[{root?, lemma?, stem}]]}]}` | One list of segments per word. |
| `timings/{n}.json` | `{reciter, source, ayat:{"1":[[startMs,endMs],…]}}` | Per-word times inside each ayah's own audio file (section 4). |
| `audio-sizes.json` | `{reciter, bytes:[…114]}` | Download size per surah, for the "≈ 120 MB" label. |
| `surah-info/{lang}/{n}.json` | schema `surah-info.schema.json` | Surah introductions. Storage only. |
| `mushaf/madani-604.json` | ayah → page | Used by the Ramadan planner's page counts. |

`{n}` is the surah number, 1–114, with no padding. `{lang}` is a code from
`apps/web/src/config/languages.ts`.

## 3. Route handlers (`{api.baseUrl}/api/…`)

The full spec is in `docs/api/openapi.yaml`. There is no authentication, and
all three answer the same for everyone.

| Route | Returns | Errors |
| --- | --- | --- |
| `GET /api/tafseer/{lang}/{slug}` | `[{languageCode, sourceName, sourceDescription, paragraphs[], ayahFrom, ayahTo}]`: one entry per run of ayat that share a commentary | `400` bad lang or slug. An empty `[]` means "coming soon". |
| `GET /api/tafseer/{lang}/{slug}/{ayah}` | `{ayahNumber, languageCode, sourceName, sourceDescription, paragraphs[]}` | `400`, or `404` (cached 5 min). |
| `GET /api/offline/{locale}` | `{surahs:[{number, slug, ayahCount, name}], tafseer:{bytes, languageCode} \| null}` | `400` |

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
- The redirect is the app's own scheme (`com.noor.quran://auth-callback`), registered in Supabase → Auth → URL configuration.
- Keep the session in Keychain (iOS) or Keystore-encrypted storage (Android).

| Table / RPC | App access | Notes |
| --- | --- | --- |
| `profiles` | select own row; update `gender`, `country_code`, `details_prompted_at` | A trigger creates the row on the first sign-in. |
| `rpc touch_last_seen()` | call at most once per 5 min while open | Also records today in `user_activity_days`. |
| `ramadan_plans` | select / upsert / delete own row | Sync rules as in `apps/web/src/lib/ramadan/ramadan-sync.ts`: push at most once a day when the hash changed, merge `completed_ranges` by union. |
| `feedback` | insert only (anon or signed in) | Rate-limited by a trigger. Columns: `rating`, `message` (≤ 1000), `locale`, `page_path`, `feedback_type`, `area`, `ayah_ref`, `translation_name`, `device_info`. |
| `surahs`, `surah_names`, `translations`, `languages`, `ui_messages` | read | Mirrors of the static files. Prefer the static files. |

**Stays on the device and is never uploaded:** bookmarks, last read
position, reading activity, settings and recitation audio (INVARIANTS #4).
Syncing any of these first needs a new migration here and an update to the
privacy page.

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
