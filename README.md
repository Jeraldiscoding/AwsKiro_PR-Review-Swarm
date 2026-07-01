# PR Review Swarm

A multi-agent AI code reviewer for GitHub pull requests. Four independent
agents — security, performance, style, and test-coverage — review every PR
in parallel and post one consolidated, deduplicated comment. Built with
[Kiro](https://kiro.dev) for Kiro Buildfest 2026 Singapore.

## Why

Group code review is inconsistent: style nitpicks get caught, security holes
don't. PR Review Swarm runs four focused, specialized reviewers on every PR
instead of relying on one generalist pass (human or AI) to catch everything.

## How it works

1. A GitHub Action triggers on `pull_request: [opened, synchronize]`.
2. The PR diff is fetched and split per-file, filtering out lockfiles/generated assets.
3. Four agents (see `agents/*.md` for their exact instructions) review the
   diff in parallel via the OpenAI API, each independently timeboxed at 20s.
4. Results are merged, deduplicated, and rendered into one markdown comment,
   grouped by category and sorted by severity.
5. On subsequent pushes, the existing comment is updated in place rather
   than duplicated.

Full requirements and design: see [`.kiro/specs/pr-review-swarm/`](.kiro/specs/pr-review-swarm/).

## Setup

```bash
npm install
cp .env.example .env   # fill in your own OPENAI_API_KEY for local testing
```

In your GitHub repo settings, add a secret named `OPENAI_API_KEY`.
`GITHUB_TOKEN` is provided automatically by GitHub Actions — no setup needed.

## Development

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # jest
```

## How we used Kiro

See [`.kiro/specs/pr-review-swarm/`](.kiro/specs/pr-review-swarm/) for the
requirements → design → tasks spec that guided this build, and
[`.kiro/steering/`](.kiro/steering/) for the persistent project rules
(TypeScript conventions, secret handling, git hygiene) that shaped every
Kiro-assisted change. `.kiro/hooks/pre-commit-quality-gate.json` runs
typecheck + lint before every commit.

## Scope decisions

- **GitHub Action, not a hosted service** — no server, no OAuth app, runs
  entirely on GitHub's infrastructure. See design.md for the full rationale.
- **Four agents, not five** — deliberately not adding a "meta-reviewer" pass;
  depth on four focused categories beats breadth.
- **Read-only review** — the swarm comments, it does not auto-apply fixes.
