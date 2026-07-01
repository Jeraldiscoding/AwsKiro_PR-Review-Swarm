# Tasks — PR Review Swarm

Work through in order. Commit after each checked-off task — commit history is
graded evidence that this spec guided the build, not just described it after the fact.

- [x] 1. Project scaffold: package.json, tsconfig.json, .gitignore, .env.example
- [ ] 2. `.github/workflows/review.yml` skeleton (trigger + secret wiring, no logic yet)
- [x] 3. `src/fetchDiff.ts` + test with a real PR to confirm diff retrieval works
- [ ] 4. `src/chunkDiff.ts` (per-file split + ignore-list filtering)
- [x] 5. Four agent prompt files in `agents/` (security, performance, style, test-coverage)
- [ ] 6. `src/callAgent.ts` — single agent call, timeout, error swallowing, schema validation
- [ ] 7. Wire ONE agent (security) end-to-end and confirm a real comment appears on a real PR
      — this is the checkpoint. Do not proceed past this until it works.
- [ ] 8. Add remaining three agents, run all four via Promise.allSettled
- [ ] 9. `src/aggregate.ts` — merge, dedupe, sort, render markdown
- [ ] 10. `src/postComment.ts` — upsert logic via hidden marker
- [ ] 11. Unit tests for aggregate.ts (dedupe + sort correctness) and chunkDiff.ts
- [ ] 12. Edge cases: empty diff, oversized diff, non-code-only PR, all-agents-fail case
- [ ] 13. Seed a demo repo/PR with one deliberate bug per category
- [ ] 14. Kiro hook: pre-commit lint + typecheck
- [ ] 15. README.md + "How we used Kiro" write-up (300 words / 2 slides)
- [ ] 16. Record demo video (<=3 min)
- [ ] 17. Verify `.kiro/` is committed: `git ls-files | grep .kiro`
- [ ] 18. Submit on Devpost

Note: tasks 1, 3, and 5 are checked off already because this scaffold was
generated in one pass — when you continue in Kiro, treat each *subsequent*
task as its own real commit rather than batching them, so the history stays
meaningful for judging.
