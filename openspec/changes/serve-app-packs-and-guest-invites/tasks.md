## 1. Code

- [x] 1.1 Zip packs, index, deterministic names, tests
- [x] 1.2 Mushaf line data, tests against the Arabic text
- [x] 1.3 Guest invites: migration, routes, SQL tests
- [x] 1.4 Profile and Ramadan sync fields, `DELETE me/ramadan`
- [x] 1.5 Play Integrity and device-key refresh
- [x] 1.6 Sentry WEB-10 and WEB-16; development reports off
- [x] 1.7 Contract, fixtures and privacy text
- [x] 1.8 Apple association file for invite links
- [x] 1.9 `make check` and `pnpm build`

## 2. Release (maintainer, in this order)

- [ ] 2.1 `pnpm data:sync` from a machine that has every `words/gloss/*` folder
- [ ] 2.2 `make db-push` **before** deploying: the sitemap and the ayah pages' index rule read `tafseer_coverage`
- [ ] 2.3 Install `quran-packs-zones.conf` and `quran-packs-location.conf`, then `nginx -t` and reload
- [ ] 2.4 `~/download-quran-data.sh`, deploy, `~/build-quran-packs.sh`
- [ ] 2.5 Check: the index answers 200; a zip answers 206 to a `Range` request and has the immutable cache header
- [ ] 2.6 When every file is on our server, remove `{supabaseStorage}` from `app-config.json`
- [ ] 2.7 iOS: set `app_clients.apple_team_id`, and `APPLE_TEAM_ID` in the site's environment (invite links)
- [ ] 2.8 Android: `GOOGLE_PLAY_INTEGRITY_CREDENTIALS`, `android_cert_sha256`; test on a device, then `enabled = true`
