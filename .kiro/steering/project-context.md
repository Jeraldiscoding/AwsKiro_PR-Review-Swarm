# Steering — Project Context

## What this is
PR Review Swarm: a GitHub Action that runs four specialized AI reviewer
agents (security, performance, style, test-coverage) in parallel on every
PR, then posts one consolidated, deduplicated comment.

## Why it exists
Built for Kiro Buildfest 2026 Singapore. Targets: Best Overall, Best
Spec-Driven Build, Best Kiro Power-User. The spec in .kiro/specs/pr-review-swarm/
is the source of truth — implementation should match it. If you (the AI)
notice the code drifting from the spec, flag it rather than silently
extending scope.

## Non-goals (do not build these without being asked)
- A web dashboard or UI
- Auto-applying fixes (read-only review only)
- More than 4 agents
- Support for any CI system other than GitHub Actions

## LLM provider
OpenAI (not Anthropic) — chat completions API with `response_format: json_object`.
Model choice is configurable via `OPENAI_MODEL` env var, default set in `.env.example`.
