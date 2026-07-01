import { Finding, AgentResult } from "./types";

const SEVERITY_RANK: Record<Finding["severity"], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const CATEGORY_LABEL: Record<Finding["category"], string> = {
  security: "🔒 Security",
  performance: "⚡ Performance",
  style: "🧹 Style",
  "test-coverage": "🧪 Test Coverage",
};

/**
 * Merges findings from all agents, deduplicating by (file, line, category)
 * and keeping the higher-severity entry on collision.
 * Requirement 3.
 */
export function dedupeFindings(all: Finding[]): Finding[] {
  const byKey = new Map<string, Finding>();

  for (const finding of all) {
    const key = `${finding.file}:${finding.line}:${finding.category}`;
    const existing = byKey.get(key);
    if (!existing || SEVERITY_RANK[finding.severity] < SEVERITY_RANK[existing.severity]) {
      byKey.set(key, finding);
    }
  }

  return Array.from(byKey.values());
}

export function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;
    if (a.file !== b.file) return a.file.localeCompare(b.file);
    return a.line - b.line;
  });
}

/**
 * Builds the final markdown comment body from all agent results.
 * Requirement 3: one comment, grouped by category, noting which agents ran.
 * Requirement 5: if zero agents succeeded, say so explicitly.
 */
export function buildCommentBody(results: AgentResult[]): string {
  const MARKER = "<!-- pr-review-swarm -->";
  const allFindings = dedupeFindings(results.flatMap((r) => r.findings));
  const failed = results.filter((r) => !r.succeeded).map((r) => r.category);
  const succeeded = results.filter((r) => r.succeeded);

  if (succeeded.length === 0) {
    return `${MARKER}\n## 🤖 PR Review Swarm\n\n⚠️ The review could not be completed — all reviewer agents failed or timed out. Please re-run the workflow.`;
  }

  if (allFindings.length === 0) {
    return `${MARKER}\n## 🤖 PR Review Swarm\n\n✅ No issues found by ${succeeded.length}/4 agents.${
      failed.length ? `\n\n⚠️ Did not complete: ${failed.join(", ")}` : ""
    }`;
  }

  const grouped = new Map<Finding["category"], Finding[]>();
  for (const f of sortFindings(allFindings)) {
    if (!grouped.has(f.category)) grouped.set(f.category, []);
    grouped.get(f.category)!.push(f);
  }

  let body = `${MARKER}\n## 🤖 PR Review Swarm\n\n`;
  body += `Reviewed by ${succeeded.length}/4 agents.`;
  if (failed.length) body += ` ⚠️ Did not complete: ${failed.join(", ")}`;
  body += "\n\n";

  for (const [category, findings] of grouped) {
    body += `### ${CATEGORY_LABEL[category]} (${findings.length})\n\n`;
    for (const f of findings) {
      const badge = f.severity === "high" ? "🔴" : f.severity === "medium" ? "🟡" : "⚪";
      body += `- ${badge} **\`${f.file}:${f.line}\`** — ${f.comment}\n`;
    }
    body += "\n";
  }

  return body.trim();
}
