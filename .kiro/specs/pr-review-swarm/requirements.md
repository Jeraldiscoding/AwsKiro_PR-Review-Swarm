# Requirements — PR Review Swarm

## Overview
An automated multi-agent code review system that runs on GitHub pull requests.
Four specialized agents (security, performance, style, test-coverage) review
a PR's diff in parallel and post one consolidated, categorized comment.

## User Stories & Acceptance Criteria (EARS notation)

### 1. Diff retrieval
**User story:** As a maintainer, I want the swarm to review exactly what changed in a PR,
so that feedback is relevant and not noisy.

- WHEN a pull request is opened or synchronized, THE SYSTEM SHALL fetch the full diff
  for that PR within 10 seconds.
- WHEN the diff exceeds a configured size threshold (default: 4000 lines),
  THE SYSTEM SHALL chunk it per-file rather than silently truncating.
- WHEN a diff contains no reviewable code changes (only markdown, lockfiles, or
  generated files), THE SYSTEM SHALL skip agent calls and post a short
  "nothing to review" comment instead of an empty or malformed one.

### 2. Parallel agent review
**User story:** As a maintainer, I want independent specialized reviewers,
so that different categories of issues don't get missed or diluted by a single generalist pass.

- WHEN a reviewable diff is available, THE SYSTEM SHALL dispatch it to four
  independent agents (security, performance, style, test-coverage) in parallel.
- EACH agent SHALL return findings as structured JSON matching the shared Finding schema
  (file, line, severity, category, comment).
- IF an agent's response fails schema validation, THE SYSTEM SHALL discard only that
  agent's output and continue with the remaining agents' results.
- IF a reviewer agent fails or times out (>20s), THE SYSTEM SHALL still post results
  from the remaining agents and explicitly note which check did not complete.

### 3. Aggregation
**User story:** As a PR author, I want one clear comment, not four separate noisy ones,
so that I can act on feedback quickly.

- WHEN all agent calls have settled (succeeded, failed, or timed out),
  THE SYSTEM SHALL merge all findings into a single result set.
- THE SYSTEM SHALL deduplicate findings that share the same (file, line, category).
- THE SYSTEM SHALL sort findings by severity (high → medium → low) within each category.
- THE SYSTEM SHALL render exactly one markdown comment summarizing all findings,
  grouped by category, with a short header noting which agents ran successfully.

### 4. Comment lifecycle
**User story:** As a maintainer, I don't want my PR spammed with a new comment on every push.

- WHEN a PR receives new commits after an initial review comment exists,
  THE SYSTEM SHALL update (edit) the existing review comment in place,
  identified via a hidden HTML marker, rather than posting a new comment.
- IF no prior review comment exists for this PR, THE SYSTEM SHALL create one.

### 5. Failure resilience
- IF the diff-fetch step fails (e.g., GitHub API error), THE SYSTEM SHALL fail the
  workflow run visibly (non-zero exit) rather than posting a misleading empty review.
- IF zero agents succeed, THE SYSTEM SHALL post a comment stating the review could not
  be completed, rather than posting nothing and failing silently.
