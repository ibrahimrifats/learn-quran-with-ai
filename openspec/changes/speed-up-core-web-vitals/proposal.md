## Why

On 6 December 2026, PageSpeed (mobile) measured the live build `414b110`
and scored home at 80, with LCP 5.5 s. Clarity field data from 25 page
views gives 69/100. Some of those views came before the 5 December fixes,
and every page has only 1–3 views. Even so, the causes below can still be
found in the code and in the live CSS and HTML:

- **Surah pages jump.** Amiri Quran uses `font-display: swap`. Abasa's CLS
  is 0.61.
- **Home LCP.** The poster is 1280 px wide even on phones, and it competes
  with about 180 KB of preloads.
- **Taps in the reader are slow.**
  - The AI model warms up in every mode.
  - The offline pack downloads everything again after each deploy.
  - A blurred modal opens when the page loads.
- **Settings jump and react slowly.**
  - The offline group renders client-only, with no placeholder.
  - Cache Storage `keys()` scans run on the main thread.

GitHub issue: _to be created_ (link here).

Decisions by the maintainer (2026-12-06):
- Warm the AI model only on AI intent.
- Amiri Quran uses `display: optional`.
- Quick wins first. The reader re-render work and per-language translations
  come in a second change.

**Goal (measurable):** Lighthouse mobile on a production build meets these
targets:

| Page | Target |
| --- | --- |
| `/` | LCP < 2.5 s |
| `/surah/abasa` | CLS < 0.1 |
| `/settings/language` | CLS < 0.1 |

Field INP on surah pages should be < 200 ms after 2–4 weeks.

## What changes

| Area | Change |
| --- | --- |
| Fonts | Amiri Quran `display: optional` (still preloaded). Only Inter latin is preloaded. |
| Home hero | A 640-wide poster for phones, chosen by `imageSrcSet`. The logo is not preloaded. The video starts after `load`. |
| AI warm-up | Only in AI mode, or on hover, focus or tap of the "Read with AI" tab. |
| Offline pack | The second-language prompt opens at idle, with no backdrop blur. |
| Settings | Skeleton for the offline group. Storage counts at idle, not on every progress change. |
| Surah pages | Juz 30 prerendered in English. |
| Settings, model | The model's size is read without creating a Quran Lab client (and so without an install) on devices where the model never opened. |

## Options considered (fonts)

| Option | LCP | CLS | Cost |
| --- | --- | --- | --- |
| Keep `swap` | same | 0.1–0.6 on long surahs | none |
| `optional` + preload **(chosen)** | same or better | ~0 | on a very slow first visit, the system Arabic font is used until the next page |
| Reserve height per ayah | same | partly fixed (text still re-wraps) | complex, brittle |

## Out of scope

- Storing the translation per language and fetching it early (D15).
- Reader re-render work (D16), `?mode` in the head script (D17), and the
  phone sidebar (D19).
- The Cloudflare HTML cache rule: a dashboard setting, noted for the
  maintainer.
