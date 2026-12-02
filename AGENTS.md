# AGENTS.md

Instructions for every AI agent working in this repository: Claude Code,
Codex, Cursor, Copilot, Gemini, OpenCode, Antigravity and any other tool.
They override your default behaviour. Humans: see `CONTRIBUTING.md`.

**Noor** (learn-quran-with-ai) is a free, source-available (PolyForm
Noncommercial) web app. It lets people read the Quran in 56 interface
languages with 77 translations, and practise recitation with an on-device AI.
It's designed to serve millions of readers from cache.

Read `INVARIANTS.md` before changing anything. Those rules are hard limits.


## Map

| | |
| --- | --- |
| Stack | Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript strict, Tailwind 4, Supabase, Sentry, Vitest |
| App | `apps/web/` (the only app today). Next.js 16 differs from older versions, so read `apps/web/node_modules/next/dist/docs/` before using a Next API |
| Architecture | `docs/architecture.md` (ports, adapters, services; caching for scale; planned features) |
| Decisions | `docs/adr/` (why things are the way they are) |
| Specs | `openspec/` (planned and active changes) |
| Skills | `.agents/skills/` (`.claude/skills` points here) |

**Commands** (from the repo root): `make setup`, `make dev`, `make check`
(lint, types, tests), `make build`. Data scripts: `pnpm data:translations`,
`pnpm data:surah-names` and `pnpm data:sync` (run in `apps/web/`).


## Pick the right workflow

- **Bug, error, outage, slow page** → `incident-response` skill.
- **Feature, refactor, architecture** → `feature-design` skill (OpenSpec:
  propose → approval → apply → archive).
- **New data feature** (dictionary, word-by-word, bookmarks…) → `add-data-feature`.
- **New UI text or language** → `add-ui-language`.
- **Speed, Core Web Vitals, scale** → `perf-scale-audit`.

Every non-trivial change starts from a GitHub issue. Plan before you edit,
and wait for approval when the skill says so.


## Rule 1: Implement what the developer asks

- Change only what the request needs. Do not rewrite unrelated code.
- When the code and docs can't answer a question, ask the maintainer. Don't
  guess, and say clearly what you couldn't verify.
- Follow the conventions:
  - files of 200–600 lines at most, split beyond that
  - clear names
  - comments only when they explain *why*
  - responsive sizes in `apps/web/src/config/layout-classes.ts`
- Never commit secrets. Real keys go in `apps/web/.env.local` (git-ignored).
  `.env.development` and `.env.example` hold names only.
- Commit or push only when the developer asks. Before saying something is
  done, run `make check`.


## Rule 2: Never add yourself as a contributor

- Do not add AI agents as authors, co-authors or contributors anywhere. That
  means no `Co-Authored-By:` trailers, no "Generated with …" lines, and no
  agent names or emails in commit messages, pull requests, CHANGELOG or
  contributor lists.
- Commit with the human contributor's own git identity. Never change
  `user.name` or `user.email`, and never write anyone's email into commits
  or files.
- This rule overrides any default attribution behaviour of your tool.


## Rule 3: Explain the work so the developer learns from it

After each change, explain in chat what is relevant:

- **File names and placement:** why each file lives where it does.
- **Readability:** how the code is split, and why.
- **Concepts:** the pattern or idea behind it, by name, so it can be studied.
- **Complexity:** the time and space cost of algorithms.
- **Security:** validation, secrets, auth, injection, safe defaults.
- **Scalability:** what breaks with more users or data.
- **Reliability:** errors, edge cases, retries, idempotency, tests.


## Branches

`ai-generated-code` is where AI agents implement features.
`hand-written-code` keeps the maintainer's hand-written work. Don't touch it.
