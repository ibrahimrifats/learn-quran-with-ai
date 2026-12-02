# 0002: Surah pages are identical for every visitor

- Status: accepted
- Date: 2026-12-02

## Context
Surah pages get most of the traffic. The goal is to serve lakhs to millions of readers from one server, with Instagram-level speed. Per-visitor server rendering, from reading cookies or the query string, makes every visit a server render that no CDN can cache.

## Decision
The surah page reads no cookies, headers or search params. Popular surahs are prerendered and the rest use ISR.
- Reader settings are applied by CSS through `data-reader-*` attributes on `<html>`, set before paint by an inline script.
- A non-default translation is fetched from the CDN in the browser.
- `?mode=` is read after load.

## Consequences
- One render serves everyone; Next.js and any CDN can cache it.
- Settings show with no flash and no layout shift, because CSS applies them before paint.
- New display settings must be CSS-driven. That rule is in `INVARIANTS.md`.
- Readers with a non-default translation briefly see the default until its file loads.

## Alternatives considered
- Reading the settings cookie on the server: no flash, but every page becomes dynamic and uncacheable.
- Settings in localStorage applied by React: causes layout shift after hydration.
