## 1. Phase 1: do less work per chunk

- [ ] 1.0 Create the GitHub issue and link it in `proposal.md`. Pending: `gh` is not installed on the dev machine. Record a baseline on one low-end Android and one iPhone before deploying (a 3-minute take; the dev console prints p50/p95 lag at the end of each take).
- [x] 1.1 Add `lib/pronunciation/streaming-ctc-decoder.ts` and its test. The parity test imports the SDK's real `decodedOf` by path. With 8 seeds × random chunk sizes, plus ties and missing `conf`, the ids, times and confidences match bit for bit, and so does `settled`. `make check` passes.
- [x] 1.2 Use the decoder in `tajweedformer-engine.ts`: read `chunk.heads`, never `chunk.decoded`. A missed chunk falls back to the SDK's decode. The judge takes an `offset`, and the decoder forgets used-up sounds. Test: the same verdicts with and without forgetting. `make check` passes.
- [x] 1.3 ~~Coalesce judging~~ Rejected: verdicts must not depend on the phone's speed (proposal, decision 4).
- [x] 1.4 `listen({ heads: ['log_probs', 'conf'], context })`. `alignToExpected` takes an optional scratch (it grows by doubling, and cell [0,0] is reset). Test: the reused tables give the same alignment. `make check` passes.
- [x] 1.5 `engine.prewarm()`, the idle model open in `ai`/`memorize` mode, only when the model is already on the device. `make check` passes.
- [x] 1.6 `inference-lag.ts` (histogram, catch-up hysteresis), `device-profile.ts` (EWMA of utilisation, tier with hysteresis, contexts already fetched, versioned storage) and `take-metrics.ts`, with tests. Development builds log a summary to the console instead of an overlay. `make check` passes.
- [ ] 1.7 Manual replay on a real device: the SDK sample clips through `listen({ from, pace: 'fast' })`, and verdicts compared with the previous build. Expect differences only in a take's last word or two.

## 2. Phase 2: threads

- [x] 2.1 Audit:
  - The cross-origin loads (EveryAyah `<audio>` and the offline audio `fetch`, Supabase, the Sentry tunnel, which is same-origin, and Google avatars) are either CORS or no-cors. Both work under `credentialless`.
  - No code calls `window.open`; sign-in is a redirect.
  - nginx only proxies.
  - The service worker caches the real network response, so the headers survive offline.
- [x] 2.2 COOP `same-origin` + COEP `credentialless` on every page in `next.config.ts`, with the `CROSS_ORIGIN_ISOLATION=off` kill switch documented in `.env.example`. `threads: 'auto'`. `make check` and `pnpm build` pass; the surah routes are `○`/`◐`. Checked on `next start`: the headers are present.
- [ ] 2.3 Manual, before production:
  - Chrome Android: `crossOriginIsolated === true` (the dev console summary), the Quran Lab frame loads, and a take works.
  - iOS Safari: everything works on one thread.
  - EveryAyah audio, offline downloads, sign-in and sharing all still work.
  - **If the Quran Lab frame is blocked, build with `CROSS_ORIGIN_ISOLATION=off`.**

## 3. Phase 3: adapt to the device

- [x] 3.1 The contexts are confirmed from Quran Lab's docs: `c8_l64`, `c16_l64` (default), `c24_l72`, `c24_l256`. Other contexts are fetched on first use.
- [x] 3.2 Tier from the profile → `c24_l72` on slow phones (`chooseContext`, with tests). `make check` passes.
- [x] 3.3 The "Catching up…" hint (`en.json` first; other languages fall back to English until translated), in place in the dock title, with `aria-live="polite"`. `make check` passes.
- [ ] 3.4 Measure on a slow phone whether `c24_l72` lowers utilisation. If not, set `adaptation.slowContext` back to the default.

## 4. Verify and close

- [ ] 4.1 Measure against every goal in `proposal.md` and write the numbers here.
- [ ] 4.2 Write an ADR, `docs/adr/0008-recitation-check-on-slow-devices.md`, after the measurements. Archive the change. (`docs/architecture.md` is already updated.)
