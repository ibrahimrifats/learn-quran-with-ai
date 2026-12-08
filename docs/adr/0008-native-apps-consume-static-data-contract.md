# 0008: The native apps consume a versioned static data contract

- Status: accepted
- Date: 2026-12-08

## Context
The iOS (`noor-quran-iOS-app`) and Android (`noor-quran-android-app`) apps
must get every web feature: reading, 77 translations, tafseer, words, audio,
offline use and accounts.

The web keeps its data in three forms: static per-surah JSON (ADR 0004), three
public route handlers, and Supabase tables protected by row-level security.
Three code bases reading that data can drift apart in silence.

## Decision
The web repo owns one documented contract, "Noor Data Contract v1"
(`docs/api/mobile-contract.md`). The apps use only what it lists. There is no
separate mobile API server.

- **Remote config:** a static `quran/app-config.json` tells the apps:
  - where data lives
  - the audio sources in failover order (EveryAyah first, then our backup copy)
  - the minimum app version
  - feature switches
- **Surah list:** `quran/surahs.json` serves the list as a static file.
- **Fixtures:** real files are copied to `data/contract/fixtures/`, and both
  apps decode them in their tests. A test in this repo fails when the copies
  are stale.
- **UI text:** generated from `src/i18n/messages` into native string files
  (`pnpm data:mobile-strings`).
- **Changes:** additive changes only. A breaking change gets a new path
  (`v2/`).

## Consequences
- **One source of truth.** The reading path stays static and costs no server
  CPU, whatever the number of app users.
- **Server control without a release.** Moving the audio fallback, forcing an
  update or switching a feature off is a one-file change.
- **Ordering.** A format change must land here before the apps rely on it.
- **Maintenance.** The fixtures and `openapi.yaml` are kept up to date as part
  of the change, not afterwards.

## Alternatives considered
- **A mobile-only REST API:** a second copy of the data and a server on the
  reading path. It costs money and can go down.
- **Kotlin Multiplatform or React Native sharing code:** couples the two apps'
  toolchains and upgrades, and makes native debugging harder. A shared
  *contract* gives the same consistency with fewer moving parts.
- **Reading Supabase tables directly for everything:** a database read per
  screen, and it doesn't work offline.
