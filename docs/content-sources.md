# Whose content we show, and on what conditions

One list of every outside text, so a release never misses a credit.

| Source | What we show | Where it is credited |
| --- | --- | --- |
| [QuranEnc.com](https://quranenc.com) | 77 translations with their notes | One linked line where the text is: reader, tafseer and ayah pages, search, saved verses, verse cards, copied and shared text. Same in the apps |
| Tafseer sources (`tafseer_sources`) | Commentary, unchanged | The source's name and description with every tafseer |
| [quran.com](https://quran.com) | Mushaf page lines, word-by-word meanings | `words/manifest.json`, Settings |
| [HadeethEnc.com](https://hadeethenc.com), [IslamHouse.com](https://islamhouse.com) | Nothing today | See below before adding any |

## Conditions from the IslamHouse.com team

QuranEnc, HadeethEnc and IslamHouse gave the maintainer permission in writing
(December 2026):

- **Credit where the text is.** A credits page is welcome but not enough.
  - Translation: `Source: QuranEnc.com`, its name and its version.
  - Hadith: `Source: HadeethEnc.com` with each hadith.
  - IslamHouse material: a link to its own page.
  - Name the other publisher or translator when there is one.
- **In full and unchanged**, exactly as published, and free for the reader.
- **The latest version before each release.** Run `pnpm data:translations`,
  then `pnpm data:sync` and `pnpm data:packs`.
- **Send them any mistake found**, rather than correcting the text here.
- **AI may only quote the text exactly, with its source.** It never
  translates, summarises, explains or rephrases it. Anything AI writes is
  labelled as coming from the app. Today no AI writes about religious text
  (`INVARIANTS.md` rule 2).

`pnpm data:translations` refuses to write anything when a file is incomplete,
or when a translation we show is no longer listed.
