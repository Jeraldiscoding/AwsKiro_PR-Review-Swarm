import * as fs from "fs";
import * as path from "path";
import { Octokit } from "@octokit/rest";
import { fetchDiff, splitDiffByFile, filterReviewableFiles } from "./fetchDiff";
import { callAgent } from "./callAgent";
import { buildCommentBody } from "./aggregate";
import { upsertComment } from "./postComment";
import { AgentResult, Category } from "./types";

const AGENT_CATEGORIES: Category[] = ["security", "performance", "style", "test-coverage"];

function loadPrompt(category: Category): string {
  return fs.readFileSync(path.join(__dirname, "..", "agents", `${category}.md`), "utf-8");
}

async function main() {
  const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
  const pullNumber = Number(process.env.PR_NUMBER);
  const githubToken = process.env.GITHUB_TOKEN;

  if (!owner || !repo || !pullNumber || !githubToken) {
    console.error("Missing required env vars: GITHUB_REPOSITORY, PR_NUMBER, GITHUB_TOKEN");
    process.exit(1);
  }

  const octokit = new Octokit({ auth: githubToken });

  // Requirement 1: fetch diff, fail loudly if this step fails (Requirement 5)
  const { rawDiff } = await fetchDiff({ octokit, owner, repo, pullNumber });

  const files = filterReviewableFiles(splitDiffByFile(rawDiff));

  if (files.length === 0) {
    await upsertComment({
      octokit,
      owner,
      repo,
      pullNumber,
      body: "<!-- pr-review-swarm -->\n## 🤖 PR Review Swarm\n\nNothing to review — no reviewable code changes in this PR.",
    });
    console.log("No reviewable files; posted skip comment.");
    return;
  }

  const combinedDiff = files.map((f) => f.patch).join("\n\n");

  // Requirement 2: dispatch to all 4 agents in parallel, isolated failures
  const settled = await Promise.allSettled(
    AGENT_CATEGORIES.map(async (category) => {
      const prompt = loadPrompt(category);
      const findings = await callAgent(prompt, category, combinedDiff);
      return { category, succeeded: true, findings } as AgentResult;
    })
  );

  const results: AgentResult[] = settled.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : { category: AGENT_CATEGORIES[i], succeeded: false, findings: [] }
  );

  const body = buildCommentBody(results);

  await upsertComment({ octokit, owner, repo, pullNumber, body });
  console.log("Review comment posted.");
}

main().catch((err) => {
  console.error("Fatal error in PR review swarm:", err);
  process.exit(1); // Requirement 5: fail visibly, don't post a misleading result
});
