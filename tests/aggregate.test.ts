import { dedupeFindings, sortFindings, buildCommentBody } from "../src/aggregate";
import { Finding, AgentResult } from "../src/types";

const f = (overrides: Partial<Finding>): Finding => ({
  file: "src/foo.ts",
  line: 10,
  severity: "medium",
  category: "security",
  comment: "test",
  ...overrides,
});

describe("dedupeFindings", () => {
  it("keeps a single finding when there is no collision", () => {
    const result = dedupeFindings([f({})]);
    expect(result).toHaveLength(1);
  });

  it("dedupes findings sharing the same file, line, and category", () => {
    const result = dedupeFindings([
      f({ severity: "low", comment: "a" }),
      f({ severity: "high", comment: "b" }),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].severity).toBe("high"); // keeps higher severity
  });

  it("does not dedupe findings in different categories on the same line", () => {
    const result = dedupeFindings([
      f({ category: "security" }),
      f({ category: "performance" }),
    ]);
    expect(result).toHaveLength(2);
  });
});

describe("sortFindings", () => {
  it("sorts by severity: high before medium before low", () => {
    const result = sortFindings([
      f({ severity: "low", line: 1 }),
      f({ severity: "high", line: 2 }),
      f({ severity: "medium", line: 3 }),
    ]);
    expect(result.map((r) => r.severity)).toEqual(["high", "medium", "low"]);
  });

  it("breaks ties by file name then line number", () => {
    const result = sortFindings([
      f({ file: "b.ts", line: 5, severity: "high" }),
      f({ file: "a.ts", line: 2, severity: "high" }),
      f({ file: "a.ts", line: 1, severity: "high" }),
    ]);
    expect(result.map((r) => `${r.file}:${r.line}`)).toEqual([
      "a.ts:1",
      "a.ts:2",
      "b.ts:5",
    ]);
  });
});

describe("buildCommentBody", () => {
  it("reports all agents failed distinctly from zero findings", () => {
    const results: AgentResult[] = [
      { category: "security", succeeded: false, findings: [] },
      { category: "performance", succeeded: false, findings: [] },
      { category: "style", succeeded: false, findings: [] },
      { category: "test-coverage", succeeded: false, findings: [] },
    ];
    const body = buildCommentBody(results);
    expect(body).toContain("could not be completed");
  });

  it("reports a clean pass when agents succeed with zero findings", () => {
    const results: AgentResult[] = [
      { category: "security", succeeded: true, findings: [] },
      { category: "performance", succeeded: true, findings: [] },
      { category: "style", succeeded: true, findings: [] },
      { category: "test-coverage", succeeded: true, findings: [] },
    ];
    const body = buildCommentBody(results);
    expect(body).toContain("No issues found");
  });

  it("notes partial failure when some agents did not complete", () => {
    const results: AgentResult[] = [
      { category: "security", succeeded: true, findings: [f({})] },
      { category: "performance", succeeded: false, findings: [] },
      { category: "style", succeeded: true, findings: [] },
      { category: "test-coverage", succeeded: true, findings: [] },
    ];
    const body = buildCommentBody(results);
    expect(body).toContain("Did not complete: performance");
  });

  it("includes the hidden marker for upsert identification", () => {
    const results: AgentResult[] = [
      { category: "security", succeeded: true, findings: [] },
    ];
    const body = buildCommentBody(results);
    expect(body).toContain("<!-- pr-review-swarm -->");
  });
});
