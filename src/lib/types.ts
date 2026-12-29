export type CommitType =
  | "feat"
  | "fix"
  | "perf"
  | "refactor"
  | "docs"
  | "style"
  | "test"
  | "chore"
  | "build"
  | "ci"
  | "revert";

export type SelectableCommitType = "auto" | CommitType;

export type InputMode = "describe" | "diff" | "pr" | "changelog";

export type ToneOption = "concise" | "standard" | "detailed";

export type VariantKey = "concise" | "standard" | "detailed" | "gitmoji";

export type AiProvider = "local" | "groq" | "openai" | "gemini";

export interface CommitTypeMeta {
  type: CommitType;
  label: string;
  emoji: string;
  description: string;
  color: string;
  badgeClass: string;
}

export interface GenerateOptions {
  mode: InputMode;
  input: string;
  type: SelectableCommitType;
  scope: string;
  breaking: boolean;
  breakingNote: string;
  issueRef: string;
  coAuthor: string;
  includeBody: boolean;
  includeGitmoji: boolean;
  tone: ToneOption;
  maxLength: 50 | 72 | 100;
  versionLabel?: string;
}

export interface CommitVariants {
  concise: string;
  standard: string;
  detailed: string;
  gitmoji: string;
}

export interface PrOutput {
  title: string;
  markdown: string;
  labels: string[];
  risk: "Low" | "Medium" | "High";
}

export interface ChangelogGroup {
  key: string;
  title: string;
  emoji: string;
  items: {
    hash?: string;
    scope?: string;
    subject: string;
    breaking?: boolean;
    raw: string;
  }[];
}

export interface ChangelogOutput {
  version: string;
  markdown: string;
  groups: ChangelogGroup[];
  totalCommits: number;
  breakingCount: number;
}

export interface GenerateResult {
  mode: InputMode;
  engine: "local" | "groq" | "openai" | "gemini";
  modelUsed: string;
  fallbackReason?: string;
  inferredType: CommitType;
  inferredScope: string;
  variants?: CommitVariants;
  pr?: PrOutput;
  changelog?: ChangelogOutput;
  diffSummary?: DiffSummary;
  generatedAt: number;
}

export interface DiffLine {
  kind: "add" | "del" | "context" | "hunk" | "meta";
  content: string;
  oldLine?: number;
  newLine?: number;
}

export interface DiffFile {
  path: string;
  oldPath?: string;
  status: "added" | "modified" | "deleted" | "renamed" | "binary";
  additions: number;
  deletions: number;
  lines: DiffLine[];
  symbols: string[];
  category: string;
}

export interface DiffSummary {
  files: DiffFile[];
  totalFiles: number;
  totalAdditions: number;
  totalDeletions: number;
  suggestedType: CommitType;
  suggestedScopes: string[];
  symbols: string[];
  isBreakingSignal: boolean;
  hasTests: boolean;
  hasDocs: boolean;
  signals?: string[];
  smartSubject?: string;
}

export type LintSeverity = "pass" | "warn" | "error";

export interface LintCheck {
  id: string;
  label: string;
  severity: LintSeverity;
  message: string;
}

export interface LintReport {
  score: number;
  grade: "A+" | "A" | "B" | "C" | "D";
  headerLength: number;
  maxLength: number;
  checks: LintCheck[];
  hasBreakingFooter: boolean;
}

export interface HistoryItem {
  id: string;
  mode: InputMode;
  message: string;
  type: CommitType;
  scope: string;
  inputPreview: string;
  engine: string;
  score?: number;
  pinned?: boolean;
  createdAt: number;
}

export interface AiSettings {
  provider: AiProvider;
  apiKey: string;
  model: string;
}
