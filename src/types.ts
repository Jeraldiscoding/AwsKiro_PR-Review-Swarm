export type Severity = "low" | "medium" | "high";
export type Category = "security" | "performance" | "style" | "test-coverage";

export interface Finding {
  file: string;
  line: number;
  severity: Severity;
  category: Category;
  comment: string;
}

export interface AgentResult {
  category: Category;
  succeeded: boolean;
  findings: Finding[];
}

export interface DiffFile {
  filename: string;
  patch: string;
}
