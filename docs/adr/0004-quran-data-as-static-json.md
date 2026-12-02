# 0004: Quran text and translations as static per-surah JSON

- Status: accepted
- Date: 2026-12-02

## Context
77 translations (about 150 MB) that never change between releases. Reads vastly outnumber writes.

## Decision
- `pnpm data:translations` converts the source CSVs into per-surah JSON: Arabic stored once, plus one file per translation per surah.
- The files are served from `public/quran` or a CDN (`NEXT_PUBLIC_QURAN_DATA_BASE_URL`) with long cache headers.
- Supabase holds only the index tables.
- Only Arabic and English Saheeh are committed to git.

## Consequences
- Static files are the cheapest and fastest thing to serve, and there's no database read on the reading path.
- Full text search across translations would need a separate index later.

## Alternatives considered
- About 480,000 ayah rows in Postgres: allows queries, but costs a database read per page and much of the free tier's space.
