import OpenAI from "openai";
import { Category, Finding } from "./types";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL ?? "gpt-5";
const TIMEOUT_MS = 20_000;

function isValidFinding(f: unknown): f is Finding {
  if (typeof f !== "object" || f === null) return false;
  const obj = f as Record<string, unknown>;
  return (
    typeof obj.file === "string" &&
    typeof obj.line === "number" &&
    ["low", "medium", "high"].includes(obj.severity as string) &&
    typeof obj.comment === "string"
  );
}

/**
 * Calls a single reviewer agent against a diff chunk.
 * Requirement 2: independent, timeboxed, never throws upward — a failure
 * here must not affect the other three agents (see aggregate.ts caller).
 */
export async function callAgent(
  systemPrompt: string,
  category: Category,
  diff: string
): Promise<Finding[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await client.chat.completions.create(
      {
        model: MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Review this diff and return ONLY the JSON object described in your instructions, no prose:\n\n${diff}`,
          },
        ],
        response_format: { type: "json_object" },
      },
      { signal: controller.signal }
    );

    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw);
    const candidates = Array.isArray(parsed.findings) ? parsed.findings : [];

    // Requirement 2: discard only malformed individual findings, not the whole batch
    return candidates
      .filter(isValidFinding)
      .map((f: Finding) => ({ ...f, category }));
  } catch (err) {
    console.error(`[agent:${category}] failed:`, err instanceof Error ? err.message : err);
    return [];
  } finally {
    clearTimeout(timeout);
  }
}
