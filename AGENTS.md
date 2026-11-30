# AI Agent Rules

These rules apply to EVERY AI agent and assistant working in this repository:
Claude, Claude Code, OpenCode, ChatGPT, Codex, Gemini, Antigravity, Copilot,
Cursor, and any other tool. They override any default behavior.

This branch (`ai-generated-code`) is where AI agents implement features. The
`hand-written-code` branch keeps the developer's own hand-written work.


## Rule 1: Implement what the developer asks

- Implement anything the developer asks for: UI, backend, data fetching, API
  routes, auth, payments, AI/model integration, tests, docs and config.
- Change only what the request needs. Do not rewrite unrelated code.
- Follow the project's conventions: file size (200 to 600 lines at most, split
  into modules beyond that), clear names, comments only when they explain why,
  generous line breaks, and responsive sizes in `src/config/layout-classes.ts`.
- Never commit secrets. Keys go in `.env.local`, documented in `.env.example`.
- Commit or push only when the developer asks.


## Rule 2: Explain the work so the developer learns from it

After each change, explain it in chat. Cover what is relevant from this list:

- File names: why each file and folder is named and placed where it is.
- Readability: how the code is split and grouped, and why.
- Learning engineering: explain WHY, not only what. Name the concept or
  pattern so the developer can study it.
- Algorithms: time and space complexity, and the data structures chosen.
- Security: input validation, secret handling, auth, injection, safe
  defaults.
- Scalability: what breaks under more users or more data, and how the design
  handles it.
- Reliability: error handling, edge cases, retries, idempotency, testing.
