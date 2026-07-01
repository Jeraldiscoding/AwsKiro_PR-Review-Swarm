import { Octokit } from "@octokit/rest";

const MARKER = "<!-- pr-review-swarm -->";

interface PostCommentParams {
  octokit: Octokit;
  owner: string;
  repo: string;
  pullNumber: number;
  body: string;
}

/**
 * Requirement 4: update the existing review comment in place if one exists
 * (identified by hidden marker), otherwise create a new one.
 */
export async function upsertComment({
  octokit,
  owner,
  repo,
  pullNumber,
  body,
}: PostCommentParams): Promise<void> {
  const { data: comments } = await octokit.issues.listComments({
    owner,
    repo,
    issue_number: pullNumber,
    per_page: 100,
  });

  const existing = comments.find((c) => c.body?.includes(MARKER));

  if (existing) {
    await octokit.issues.updateComment({
      owner,
      repo,
      comment_id: existing.id,
      body,
    });
  } else {
    await octokit.issues.createComment({
      owner,
      repo,
      issue_number: pullNumber,
      body,
    });
  }
}
