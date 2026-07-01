# Design — PR Review Swarm

## Architecture

```
PR opened/synchronized (GitHub Actions trigger)
        |
        v
1. fetchDiff.ts        -> pulls PR diff via GitHub REST API (octokit)
        |
        v
2. chunkDiff.ts         -> splits diff per-file if oversized; filters
                           non-reviewable files (lockfiles, generated assets)
        |
        v
3. callAgent.ts x4       -> Promise.allSettled across 4 agent prompts,
   (parallel, isolated)     each with its own system prompt file in /agents,
                            each independently timeboxed (20s) and validated
        |
        v
4. aggregate.ts          -> merge findings, dedupe by (file, line, category),
                            sort by severity, build markdown body
        |
        v
5. postComment.ts        -> upsert PR comment via GitHub API, identified
                            by hidden marker <!-- pr-review-swarm -->
```

## Components

- **fetchDiff.ts** — wraps `octokit.pulls.get` with `mediaType.format: "diff"`.
  Returns raw diff text + list of changed filenames.
- **chunkDiff.ts** — splits by `diff --git` boundaries; drops files matching
  an ignore list (`*.lock`, `dist/**`, `*.svg`, etc.) defined in steering.
- **agents/*.md** — one system prompt per reviewer. Each prompt instructs the
  model to return `{ "findings": Finding[] }` only, no prose, and defines
  what that agent does and does not flag (keeps categories non-overlapping).
- **callAgent.ts** — thin wrapper around the OpenAI chat completions call.
  Takes (systemPrompt, category, diffChunk) -> Finding[]. Uses AbortController
  for the 20s timeout. Any error (timeout, malformed JSON, schema mismatch)
  is caught locally and resolves to an empty array — never throws upward.
- **aggregate.ts** — pure function: `Finding[][] -> { markdown: string, ranOk: boolean[] }`.
  Dedupe key: `${file}:${line}:${category}`. Sort: severity desc, then file, then line.
- **postComment.ts** — lists existing PR comments, finds one containing the
  hidden marker, PATCHes it if found, POSTs a new one if not.

## Data contract (Finding)

```ts
interface Finding {
  file: string;
  line: number;
  severity: "low" | "medium" | "high";
  category: "security" | "performance" | "style" | "test-coverage";
  comment: string;
}
```

## Key decisions & rationale

- **GitHub Action, not a hosted webhook service.** No server to run, no OAuth
  app to register, no hosting bill — runs entirely on GitHub's infrastructure
  using repo secrets. Trade-off: slightly less "impressive" as infra, but
  dramatically lower risk for a 3-day build. Documented here so a judge
  reading the design doc understands this was a deliberate scope decision,
  not an oversight.
- **Promise.allSettled, not Promise.all**, for agent calls — a single
  agent failure must never take down the other three (Requirement 2).
- **Dedup key excludes the comment text itself** — two agents flagging the
  same file/line/category with slightly different wording still count as
  one finding; we keep whichever has higher severity.
- **Comment upsert via hidden marker**, not "always edit the last bot comment"
  — avoids accidentally editing an unrelated bot's comment on the same PR.

## Out of scope (explicitly, for this build)

- Auto-fixing/applying diffs (read-only review only)
- A 5th "meta-reviewer" pass — four focused agents outperform five shallow ones
- Web dashboard — the Action + PR comment IS the product
