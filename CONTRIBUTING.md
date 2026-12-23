# Contributing to Noor

> **Use the `ai-generated-code` branch.** We no longer maintain `main`.
> Clone, branch from and open pull requests against `ai-generated-code`.

Thank you for helping. Noor is free for everyone, and contributions keep it
that way. You can work by hand or with any AI coding tool: the repository
carries its own instructions, so your agent needs no briefing.

## Start in two minutes

```bash
git clone -b ai-generated-code https://github.com/ibrahimrifats/learn-quran-with-ai.git
cd learn-quran-with-ai
make setup      # install dependencies
make dev        # http://localhost:3000
```

No keys are needed to run it. Without Supabase, data comes from the files in
`apps/web/public/quran`, and sign-in shows "not set up". To connect your own
Supabase project, see `apps/web/supabase/README.md`.

> **Local translations:** only `english_saheeh` is committed in
> `apps/web/public/quran/translations/` (the other 76 translations are
> git-ignored and served from the CDN in production). When switching to another
> language locally without extra files, surahs fall back to English. To load
> other translations locally, either run
> `cd apps/web && pnpm data:translations` (downloads them from QuranEnc.com) or set
> `NEXT_PUBLIC_QURAN_DATA_BASE_URL` in `apps/web/.env.local` to your Quran data
> CDN. Do not commit generated translation files.

## How work flows

```
Idea      → GitHub issue (bug / feature / translation template)
Approved  → OpenSpec change in openspec/changes/ (proposal, design, tasks)
Built     → pull request: `make check` passes, CI green
Done      → OpenSpec change archived, issue closed
```

- **Bugs:** open an issue, reproduce it, fix it with a test that fails before
  the fix.
- **Features:** discuss in an issue first. Larger work starts with an OpenSpec
  proposal (`make openspec` lists active changes), so the plan is agreed
  before code is written.
- **Translations of the interface:** edit
  `apps/web/src/i18n/messages/{code}.json` and run `make test`. See
  `apps/web/src/i18n/README.md`. Reviews by native speakers are the most
  valuable contribution of all.

Before opening a pull request, run `make check`. CI runs the same checks plus
a production build.

## Working with an AI agent

Every agent reads these files automatically or on request:

| File | What it gives the agent |
| --- | --- |
| `AGENTS.md` | Map of the project, commands, which workflow to use, rules |
| `INVARIANTS.md` | Hard limits (privacy, caching, Quran text unchanged…) |
| `.agents/skills/` | Step-by-step workflows: `incident-response`, `feature-design`, `add-data-feature`, `add-ui-language`, `performance`, `quality-review`, and OpenSpec's `openspec-*` |
| `docs/architecture.md`, `docs/adr/` | How the code is organised and why |

Claude Code also finds the skills through `.claude/skills` (a link to
`.agents/skills`). On Windows, enable symlinks in git
(`git config core.symlinks true`) or point your tool at `.agents/skills`.

**Recommended extra skills** (security audit, Lighthouse and Core Web Vitals,
debugging discipline): `make agent-skills`. They install on your machine, not
into the repository, under their authors' licenses.

Rules for AI-assisted contributions:

- You are responsible for every line you submit. Review it and run it.
- Never add an AI tool as author or co-author (`AGENTS.md`, Rule 2).
- Mark translations an AI drafted, so a native speaker can review them.

## License

Noor is **source-available** under the PolyForm Noncommercial License 1.0.0
(`LICENSE`): free to use, study, change and share for any noncommercial
purpose. By contributing, you agree your contribution is licensed under the
same terms. Quran translations keep their own licenses and attributions
(QuranEnc.com, quran.com); check them before adding a new source.
