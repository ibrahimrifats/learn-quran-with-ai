# Analytics event catalog (web, iOS, Android)

One list of usage events for every Noor client, so a report in GA4 means the
same thing whichever app sent it. **A client may send only what is listed
here**, and the privacy policy (`privacy` in `en.json`) must describe it in
the same change (INVARIANTS #4).

| Client | Sends with | Where it is typed |
| --- | --- | --- |
| Web | GA4 `gtag` (`lib/analytics/google-analytics.ts`) | today: the 3 Ramadan events only |
| iOS | Google Analytics for Firebase, `FirebaseAnalyticsCore` (no ad ID) | `NoorModel/AnalyticsEvent.swift` (ADR 0007 in the iOS repo) |
| Android | Google Analytics for Firebase, without the ad-ID module | to mirror `AnalyticsEvent.swift` |

All three report into the **same GA4 property** ("Quran AI", `G-NZ73908S9T`):
the web stream plus one iOS and one Android app stream from a Firebase
project linked to it. Filter by `platform` / stream to split them.

## Rules

- `snake_case` names, at most **40** characters; at most **25** parameters;
  string values at most **100** characters (GA4 limits). User-property names at
  most 24 characters, values at most 36.
- Never Firebase's reserved names or prefixes (`firebase_`, `google_`, `ga_`;
  e.g. `notification_open`, `session_start`, `error`). This is why a reminder tap
  is `reminder_open`.
- **Never** a name, email, anything typed, recitation audio, the result for a
  single word, a user ID, or a precise location. Surah and ayah numbers are
  public facts, not personal data.
- Booleans are sent as the text `"true"` / `"false"` (what `gtag` does on the web).
- Failure reasons are fixed codes (`model_unavailable`), never error messages.
- No advertising ID, Google signals off, ad personalisation off. The apps have
  an off switch in Profile ("Share anonymous usage data").

## Events

Parameters in **bold** should be registered as GA4 custom dimensions
(Admin → Custom definitions); without them the reports below are empty.

### Screens and reading

| Event | Parameters | Answers |
| --- | --- | --- |
| `screen_view` | `screen_name`: home, verse_flow, dashboard, profile, reader, ramadan, learn, onboarding, feedback | Which screens are used |
| `surah_open` | **`surah`** (1–114), **`mode`**: read / ai / memorize, **`source`**: home, dashboard, notification, ramadan, verse_flow, onboarding, next_prev | **Top surahs**, and usage of Read vs Read with AI vs Memorise |
| `read_session_end` | `surah`, `mode`, `duration_sec` | Time spent per surah and mode |
| `reader_mode_change` | `surah`, `from`, `to` | Which modes people switch to |
| `tafseer_open` | `surah` | Tafseer use |
| `translation_change` | `translation_id` | Popular translations |
| `reader_setting_change` | `setting`: script, word_by_word, transliteration, show_translation; `value` | Reading preferences |
| `content_load_failed` | `kind`: surah | Offline or data failures |

### Read with AI and Memorise

| Event | Parameters | Answers |
| --- | --- | --- |
| `practice_start` | `surah`, `mode`: ai / memorize | Practice volume |
| `practice_end` | `surah`, `mode`, **`result`**: ended / cancelled / failed, `failure_reason`, `checks_count`, `duration_sec` | Completion rate, failures |
| `mic_permission` | `result`: granted / denied | Microphone drop-off |
| `model_download` | `status`: start / success / fail, `duration_sec` | AI model download funnel |
| `checks_details_open` | `surah` | Interest in tajweed checks |
| `memorize_peek` / `memorize_reveal_all` | `surah` | How Memorise is used |

### Verse Flow

| Event | Parameters |
| --- | --- |
| `verse_like` / `verse_bookmark` / `verse_share` | `surah` |
| `verse_random` | none |

### Ramadan plan (same as the web today)

| Event | Parameters |
| --- | --- |
| `ramadan_open` | none |
| `ramadan_plan_created` / `ramadan_plan_updated` | `khatms`, `days`, `has_sessions` (the web also sends `has_skip_days`, `has_previous_reading`) |
| `ramadan_plan_deleted` | none (web) |
| `ramadan_pages_logged` | `pages` |

### Courses (Arabic, Tajweed)

| Event | Parameters | Answers |
| --- | --- | --- |
| `course_open` | **`course`**: arabic_letters, tajweed, vocabulary, grammar; `status`: coming_soon | Demand before the courses ship. iOS: wired when the Learn screen is reachable again |
| `lesson_complete` (planned) | `course`, `lesson_id` | Course progress, once lessons exist |

### Onboarding, account, habits

| Event | Parameters |
| --- | --- |
| `onboarding_step_view` | `step`, `index` (drop-off funnel) |
| `onboarding_complete` | `exit`: home / read_fatihah, `daily_minutes`, `arabic_level`, `goals` (sorted, comma-separated) |
| `login` (GA recommended) | `method`: apple / google |
| `daily_goal_set` | `minutes` |
| `notification_permission` | `result`: allowed / denied, `source`: onboarding / profile |
| `reminder_open` | **`kind`**: daily, verse, night_mulk, night_quls |
| `reminder_toggle` | `kind`, `on` |
| `feedback_submit` | none |
| `language_change` | `lang` |

### User properties

`app_language`, `script` (uthmani / indopak), `arabic_level`, `has_account`
(true / false), `reminders_on` (true / false).

## Reports to build in GA4

- **Feature usage:** Explore → Free form, rows `event_name`, filter
  `surah_open`, breakdown `mode` (Read / Read with AI / Memorise).
- **Top surahs:** rows `surah`, metric event count, filter `surah_open`.
- **AI practice health:** `practice_end` by `result`; `model_download` by `status`.
- **Onboarding funnel:** Funnel exploration over `onboarding_step_view.index` 0…12, then `onboarding_complete`.
- **Reminders:** `reminder_open` by `kind`.
- **Key events:** `onboarding_complete`, `practice_end` (result = ended), `ramadan_plan_created`.

## Suggested next (not sent yet)

- `audio_play` (`surah`, `source_index`) and `audio_failover`, when the iOS player lands.
- `daily_goal_reached` (`minutes`): one per day, from the activity store.
- `search` (GA recommended, no query text: only `result_count`).
- Web: the same `surah_open` / `practice_*` events, so web and apps compare directly.
- Microsoft Clarity for the apps (heatmaps, dead taps): a separate change, with masking of every personal field.
