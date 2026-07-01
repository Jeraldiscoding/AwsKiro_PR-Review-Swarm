import { Octokit } from "@octokit/rest";
import { DiffFile } from "./types";

interface FetchDiffParams {
  octokit: Octokit;
  owner: string;
  repo: string;
  pullNumber: number;
}

/**
 * Fetches the raw diff for a PR, plus the list of changed files.
 * Requirement 1: fetch the full diff for a PR within 10 seconds.
 */
export async function fetchDiff({
  octokit,
  owner,
  repo,
  pullNumber,
}: FetchDiffParams): Promise<{ rawDiff: string; files: string[] }> {
  const { data: rawDiff } = await octokit.pulls.get({
    owner,
    repo,
    pull_number: pullNumber,
    mediaType: { format: "diff" },
  });

  const { data: fileList } = await octokit.pulls.listFiles({
    owner,
    repo,
    pull_number: pullNumber,
    per_page: 100,
  });

  return {
    rawDiff: rawDiff as unknown as string,
    files: fileList.map((f) => f.filename),
  };
}

/**
 * Splits a unified diff into per-file chunks.
 * Requirement 1: chunk per-file rather than truncating silently when oversized.
 */
export function splitDiffByFile(rawDiff: string): DiffFile[] {
  const chunks = rawDiff.split(/^diff --git /m).filter(Boolean);

  return chunks.map((chunk) => {
    const patch = "diff --git " + chunk;
    const match = chunk.match(/a\/(\S+)\s+b\/(\S+)/);
    const filename = match ? match[2] : "unknown";
    return { filename, patch };
  });
}

const IGNORE_PATTERNS = [
  /\.lock$/,
  /^package-lock\.json$/,
  /^dist\//,
  /^build\//,
  /\.svg$/,
  /\.png$/,
  /\.jpg$/,
  /\.md$/,
];

/**
 * Filters out non-reviewable files per the steering ignore list.
 */
export function filterReviewableFiles(files: DiffFile[]): DiffFile[] {
  return files.filter(
    (f) => !IGNORE_PATTERNS.some((pattern) => pattern.test(f.filename))
  );
}
