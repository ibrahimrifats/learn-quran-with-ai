# Core Web Vitals, 6 December 2026: what was left after the first pass

A follow-up to `2026-12-05-core-web-vitals.md`. The OpenSpec change is
`openspec/changes/speed-up-core-web-vitals/`.

## 1. Where we started

**Field data (Clarity, 25 page views):** score 69, LCP 3.7 s, INP 340 ms,
CLS 0.14. Read it with care:
- Part of the window came before the 5 December deploy.
- Each page had only 1–3 views.
- `/settings` showed an LCP of 330 s. That was a tab left in the background.

**Lab data (PageSpeed mobile) on the live build `414b110`:**

| Performance | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- |
| 80 | 1.1 s | **5.5 s** | 30 ms | 0 |

**Checked on the live site:**
- The server answers in about 0.35 s once warm.
- Cloudflare does not cache HTML (`cf-cache-status: DYNAMIC`), even though
  pages send `s-maxage`.
- Every image has a width and height.

## 2. Root causes still present

| Problem | Cause |
| --- | --- |
| Home LCP 5.5 s | The LCP is the hero poster. It was 1280 px wide (108 KB) even on phones, and it shared the network with about 200 KB of other preloads: Inter latin-ext 85 KB, Inter latin 48 KB, Amiri Quran 46 KB and the logo 19 KB. React 19 adds a preload for every `<img>` that is not lazy and not `fetchPriority="low"`, which is how the logo was preloaded. |
| Surah pages jump (Abasa CLS 0.61) | Amiri Quran used `display: swap`. The Arabic painted in a fallback font, then every ayah wrapped again when the font arrived. |
| Slow taps in the reader | The AI model warmed up on every surah visit, in every mode. That loaded Quran Lab's script, frame and worker while the reader was starting to tap. |
| Slow taps after switching language | A download prompt opened on load, over a full-page `backdrop-blur`. |
| Settings jump (CLS 0.25) | "Offline & storage" rendered client-only with no placeholder, so the whole group popped in. |
| Settings feel slow, and extra installs | Asking how big the model is created a Quran Lab client on every Settings visit. That is an install, plus the script, frame and worker, even for visitors who never used AI. Storage was also recounted with Cache Storage `keys()` whenever a download started or stopped. |

## 3. What changed

| Area | Change | Files |
| --- | --- | --- |
| LCP | Preload Inter latin only. latin-ext still loads when needed, through `unicode-range`. | `app/fonts.ts` |
| CLS | Amiri Quran `display: "optional"`, still preloaded | `app/fonts.ts` |
| LCP | Logo `fetchPriority="low"`, so it is no longer preloaded | `brand/noor-logo.tsx` |
| LCP | 640-wide posters for phones (8 KB light, 23 KB dark). Each preload uses a media query so a phone fetches only its own file. | `home/hero-section.tsx`, `public/*-640.webp`, `public/sw.js` |
| LCP | Hero video starts after `load` and idle | `media/looping-video.tsx` |
| INP | The model warms up only on intent: in a mic mode, or on hover, focus or press of its tab | `reader/hooks/use-reader-session.ts`, `reader/reader-controls.tsx`, `ui/segmented-control.tsx` |
| INP | Download prompt opens at idle; dialogs have no backdrop blur | `offline/offline-pack-starter.tsx`, `ui/confirm-dialog.tsx` |
| CLS | Same-size skeleton for "Offline & storage"; the storage line's height is reserved | `settings/offline/offline-settings-skeleton.tsx`, `settings-list.tsx`, `offline-settings.tsx` |
| INP, installs | Model size is 0 without creating a client when the model never opened on this device. Storage is recounted at idle. | `pronunciation/tajweedformer-model.ts` (+ tests), `settings/offline/use-offline-overview.ts` |
| Cold visits | Juz 30 is prerendered in English | `app/[locale]/surah/[slug]/page.tsx` |

**Preloads per page, measured in the built HTML:**

| Page | Before | After |
| --- | --- | --- |
| Home on a phone | About 306 KB: 3 fonts, the 108 KB poster and the logo | About 102 KB: 2 fonts and the 8 KB poster |
| Every other page | 3 fonts and the logo | 2 fonts |

## 4. Decisions

- **Model warm-up.** This reverses the 5 December choice to warm the model
  in every mode. The maintainer chose this on 6 December.
- **The pack key keeps `BUILD_ID`, on purpose.** Each deploy clears the
  page cache (INVARIANT 8). Without `BUILD_ID`, a reader would believe they
  were ready to read offline while their pages were gone.
- **No re-scroll after fonts load for `#ayah-N` links.** With `optional`,
  the Quran font never swaps in late, so nothing re-wraps around the target.

## 5. Still to do

- [ ] Lighthouse mobile on a production build, before and after, for:
  - `/`
  - `/surah/abasa`
  - `/fr/surah/al-fatihah`
  - `/settings/language`
  - `/bn/settings`

  Fill in the results here.
- [ ] Re-read Clarity in 2–4 weeks, counting only views after the deploy.
- [ ] Change 2:
  - store the reader's translation per language and fetch it early
  - fewer re-renders when the mode or view changes
  - put `?mode` in the head script
  - mount the phone sidebar lazily
  - load the engine module lazily in Read mode
  - make the download prompt non-modal
- [ ] Cloudflare: a Cache Rule so HTML is cached at the edge. This is a dashboard setting, for the maintainer.
