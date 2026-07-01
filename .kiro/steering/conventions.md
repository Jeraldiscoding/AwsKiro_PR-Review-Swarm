# Steering — Coding Conventions

These are instructions for the AI, not documentation for humans. Follow them
on every task in this repo without being reminded.

## Language & style
- TypeScript strict mode. No `any` — use `unknown` and narrow, or define a proper type.
- No file proliferation: never create `foo-new.ts`, `foo-fixed.ts`, `foo-v2.ts`.
  Edit the existing file. If a rewrite is needed, replace the file's contents.
- Prefer small, single-purpose functions over large ones. Each file in `src/`
  should have one clear responsibility (see design.md for the intended split).
- Async code: always handle rejection explicitly. Nothing in the agent-calling
  path may throw uncaught — every agent failure must degrade gracefully per
  requirements.md Requirement 2.

## Testing
- Any new logic in `aggregate.ts` or `chunkDiff.ts` needs a matching Jest test.
- Tests should cover at least one edge case, not just the happy path.

## Secrets & environment
- Never hardcode API keys. Always read from `process.env`.
- `.env` must stay in `.gitignore`. `.env.example` documents required vars
  with placeholder values only.
- Before committing, scan for anything that looks like a real key
  (sk-, ghp_, AKIA...) and stop if found.

## Git hygiene
- Commit after completing each task in tasks.md, not in one giant batch at the end.
- Commit messages should reference the task number, e.g. "task 6: callAgent with timeout + validation"

## Ignore list (files the swarm should never review)
`*.lock`, `package-lock.json`, `dist/**`, `build/**`, `*.svg`, `*.png`, `*.md` (unless explicitly enabled)
