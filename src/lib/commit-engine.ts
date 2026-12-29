import { looksLikeGitDiff, parseGitDiff } from "./diff-parser";
import { COMMIT_TYPE_MAP } from "./presets";
import type {
  ChangelogGroup,
  ChangelogOutput,
  CommitType,
  CommitVariants,
  DiffSummary,
  GenerateOptions,
  GenerateResult,
  PrOutput,
} from "./types";

const VERB_CONVERSION: Record<string, string> = {
  added: "add",
  adding: "add",
  adds: "add",
  created: "create",
  creating: "create",
  creates: "create",
  built: "build",
  building: "build",
  implemented: "implement",
  implementing: "implement",
  introduced: "introduce",
  introducing: "introduce",
  fixed: "fix",
  fixing: "fix",
  fixes: "fix",
  resolved: "resolve",
  resolving: "resolve",
  patched: "patch",
  patching: "patch",
  corrected: "correct",
  updated: "update",
  updating: "update",
  updates: "update",
  changed: "change",
  changing: "change",
  modified: "modify",
  modifying: "modify",
  refactored: "refactor",
  refactoring: "refactor",
  simplified: "simplify",
  simplifying: "simplify",
  extracted: "extract",
  extracting: "extract",
  removed: "remove",
  removing: "remove",
  deleted: "delete",
  deleting: "delete",
  dropped: "drop",
  cleaned: "clean",
  moved: "move",
  moving: "move",
  renamed: "rename",
  renaming: "rename",
  replaced: "replace",
  replacing: "replace",
  switched: "switch",
  switching: "switch",
  migrated: "migrate",
  migrating: "migrate",
  upgraded: "upgrade",
  upgrading: "upgrade",
  bumped: "bump",
  bumping: "bump",
  improved: "improve",
  improving: "improve",
  optimized: "optimize",
  optimizing: "optimize",
  sped: "speed",
  prevented: "prevent",
  preventing: "prevent",
  enabled: "enable",
  enabling: "enable",
  disabled: "disable",
  disabling: "disable",
  supported: "add support for",
  handled: "handle",
  handling: "handle",
  wrapped: "wrap",
  integrated: "integrate",
  configured: "configure",
  documented: "document",
  tested: "add tests for",
  reverted: "revert",
  reverting: "revert",
  restored: "restore",
  formatted: "format",
  styled: "style",
};

const KNOWN_TYPE_KEYWORDS: { type: CommitType; re: RegExp }[] = [
  { type: "revert", re: /\b(revert|rollback|undo)\b/i },
  { type: "fix", re: /\b(fix|bug|error|crash|race condition|issue|broken|regression|typo|overflow|leak|null|undefined|404|500|fail|incorrect)\b/i },
  { type: "perf", re: /\b(perf|performance|faster|speed|latency|memoiz|cache|caching|lazy|virtual|debounce|throttle|bundle size|memory)\b/i },
  { type: "test", re: /\b(test|tests|unit test|e2e|vitest|jest|playwright|cypress|coverage|spec|assertion)\b/i },
  { type: "docs", re: /\b(readme|docs|documentation|jsdoc|comment|changelog|guide|markdown)\b/i },
  { type: "ci", re: /\b(github actions|workflow|pipeline|ci\/cd|ci |travis|circleci|deploy action)\b/i },
  { type: "build", re: /\b(webpack|vite|tsconfig|dockerfile|build script|bundler|upgrade dep|bump |dependencies|package\.json|nextjs|tailwind)\b/i },
  { type: "style", re: /\b(format|prettier|eslint|whitespace|indent|spacing|padding|margin|color|font|css|tailwind class|alignment|responsive)\b/i },
  { type: "refactor", re: /\b(refactor|extract|rename|restructure|simplify|clean up|cleanup|decouple|reorganize|consolidate|move )\b/i },
  { type: "chore", re: /\b(chore|gitignore|license|env example|maintenance|housekeeping|cleanup unused)\b/i },
  { type: "feat", re: /\b(add|create|implement|introduce|build|new |support|enable|allow|integrate|rotation|oauth|passkey|dark mode|modal|drawer|export)\b/i },
];

const SCOPE_KEYWORDS: { scope: string; re: RegExp }[] = [
  { scope: "auth", re: /\b(auth|login|logout|jwt|token|oauth|session|password|passkey|cookie|sso)\b/i },
  { scope: "api", re: /\b(api|endpoint|route|rest|graphql|webhook|http|request|response|pagination|cors)\b/i },
  { scope: "db", re: /\b(database|postgres|sql|prisma|drizzle|migration|schema|query|redis|index)\b/i },
  { scope: "ui", re: /\b(ui|button|modal|drawer|header|navbar|footer|card|layout|theme|sidebar|toast|tab|css|tooltip)\b/i },
  { scope: "search", re: /\b(search|autocomplete|filter|query)\b/i },
  { scope: "cli", re: /\b(cli|terminal|command|flag|hook|alias|shell)\b/i },
  { scope: "deps", re: /\b(dependency|dependencies|package|upgrade|bump|npm|pnpm|yarn)\b/i },
  { scope: "docs", re: /\b(readme|docs|documentation|guide)\b/i },
  { scope: "ci", re: /\b(ci|workflow|github actions|pipeline)\b/i },
];

export function inferTypeFromText(text: string): CommitType {
  for (const rule of KNOWN_TYPE_KEYWORDS) {
    if (rule.re.test(text)) return rule.type;
  }
  return "feat";
}

export function inferScopeFromText(text: string): string {
  for (const rule of SCOPE_KEYWORDS) {
    if (rule.re.test(text)) return rule.scope;
  }
  return "";
}

export interface DetectedSettings {
  type: CommitType;
  scope: string;
  breaking: boolean;
  breakingNote: string;
  issueRef: string;
  coAuthor: string;
  includeBody: boolean;
  tone: "concise" | "standard" | "detailed";
  maxLength: 50 | 72 | 100;
  detectedCount: number;
}

const BREAKING_RE =
  /\b(breaking[\s-]*change|breaking:|backwards?[\s-]*incompatible|non-backwards|incompatible change|major version|dropped support|remove[ds]? support for|renamed (?:public |rest )?(?:api|endpoint|param|parameter|prop|method))\b/i;

export function detectSettingsFromInput(rawInput: string): DetectedSettings | null {
  const text = rawInput.trim();
  if (text.length < 3) return null;

  const isDiff = looksLikeGitDiff(text);
  const diffSummary = isDiff ? parseGitDiff(text) : null;

  const type = diffSummary?.suggestedType ?? inferTypeFromText(text);
  const scope = diffSummary?.suggestedScopes[0] || inferScopeFromText(text);

  // Detect breaking change signals from diff OR prose
  const proseBreaking = BREAKING_RE.test(text);
  const breaking = Boolean(diffSummary?.isBreakingSignal) || proseBreaking;
  let breakingNote = "";
  if (breaking) {
    const explicit = text.match(/BREAKING[\s-]*CHANGE:\s*(.+)/i);
    if (explicit?.[1]) {
      breakingNote = explicit[1].trim().replace(/\.+$/, "");
    } else if (diffSummary?.isBreakingSignal) {
      breakingNote = "Removed or renamed exported symbol(s); review downstream callers.";
    } else {
      const sentences = text.split(/(?<=[.!?])\s+|\n+/);
      const hit = sentences.find((s) => BREAKING_RE.test(s));
      if (hit) breakingNote = hit.trim().slice(0, 120);
    }
  }

  // Detect issue / ticket references (Closes #142, Fixes #208, ENG-88, JIRA-123, #45)
  let issueRef = "";
  const explicitIssue = text.match(
    /\b((?:closes|fixes|resolves|refs|relates(?:\s+to)?)\s+(?:#\d+|[A-Z]{2,10}-\d+))/i
  );
  if (explicitIssue?.[1]) {
    const raw = explicitIssue[1].trim();
    issueRef = raw.charAt(0).toUpperCase() + raw.slice(1);
  } else {
    const hashNum = text.match(/(?:^|\s)(#\d{1,6})\b/);
    const jiraKey = text.match(/\b([A-Z]{2,8}-\d{1,5})\b/);
    if (hashNum?.[1]) issueRef = `Closes ${hashNum[1]}`;
    else if (jiraKey?.[1] && !/^(SHA|UTF|ISO|RFC|HTTP|ERR|JWT|AES|RSA)-\d+$/i.test(jiraKey[1])) {
      issueRef = `Refs: ${jiraKey[1]}`;
    }
  }

  // Detect co-author trailer (Co-authored-by: Name <email> OR paired/with Name <email>)
  let coAuthor = "";
  const coExplicit = text.match(/co-authored-by:\s*([^\n<>]+<[^>\s]+@[^>\s]+>)/i);
  const coInline = text.match(/\b(?:with|paired with|alongside)\s+([A-Z][a-zA-Z' -]{1,30}<[^>\s]+@[^>\s]+>)/);
  if (coExplicit?.[1]) {
    coAuthor = coExplicit[1].trim();
  } else if (coInline?.[1]) {
    coAuthor = coInline[1].trim();
  }

  // Detect body, tone, and margin length from input richness
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const wordCount = text.split(/\s+/).length;
  const isComplex =
    (diffSummary && (diffSummary.totalFiles >= 2 || diffSummary.totalAdditions + diffSummary.totalDeletions >= 25)) ||
    lines.length >= 3 ||
    wordCount >= 28;
  const isShort = !diffSummary && lines.length === 1 && wordCount <= 10;

  const tone: "concise" | "standard" | "detailed" = isComplex
    ? "detailed"
    : isShort
    ? "concise"
    : "standard";
  const includeBody = isComplex || wordCount >= 18;
  const maxLength: 50 | 72 | 100 = isShort ? 50 : breaking || wordCount > 45 ? 100 : 72;

  let detectedCount = 1; // type is always detected
  if (scope) detectedCount += 1;
  if (breaking) detectedCount += 1;
  if (issueRef) detectedCount += 1;
  if (coAuthor) detectedCount += 1;

  return {
    type,
    scope,
    breaking,
    breakingNote,
    issueRef,
    coAuthor,
    includeBody,
    tone,
    maxLength,
    detectedCount,
  };
}

function toImperative(raw: string): string {
  let clean = raw
    .trim()
    .replace(/^[-*•\d.)\s]+/, "")
    .replace(/\.+$/, "")
    .replace(/\s+/g, " ");

  // Strip common conversational prefixes
  clean = clean.replace(
    /^(i\s+|we\s+|this commit\s+|this change\s+|changed to\s+|just\s+|basically\s+)/i,
    ""
  );

  // Convert first word if past/progressive/3rd-person
  const parts = clean.split(" ");
  if (parts.length > 0) {
    const first = parts[0].toLowerCase();
    if (VERB_CONVERSION[first]) {
      parts[0] = VERB_CONVERSION[first];
    } else if (/^[A-Z][a-z]+/.test(parts[0]) && !/^(JWT|API|HTTP|CSS|HTML|URL|SQL|CLI|UI|UX|PDF|JSON|XML|SDK|SSO|OAuth|GitHub|React|Next)/.test(parts[0])) {
      parts[0] = parts[0].charAt(0).toLowerCase() + parts[0].slice(1);
    }
  }

  return parts.join(" ").trim();
}

function wrapText(text: string, width = 72): string {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= width) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.join("\n");
}

function truncateSubject(subject: string, maxSubjectLen: number): string {
  if (subject.length <= maxSubjectLen) return subject;
  const clauses = subject.split(/\s*(?:,\s*(?:and|which|where|with|so|allowing)|—|;\s*|\.\s+)\s*/i);
  if (clauses[0] && clauses[0].length <= maxSubjectLen && clauses[0].length >= 14) {
    return clauses[0].replace(/\.+$/, "").trim();
  }
  const cut = subject.slice(0, Math.max(10, maxSubjectLen));
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 12 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:-]+$/, "");
}

function buildPrefix(
  type: CommitType,
  scope: string,
  breaking: boolean,
  withEmoji: boolean
): string {
  const emoji = withEmoji ? `${COMMIT_TYPE_MAP[type].emoji} ` : "";
  const cleanScope = scope.trim().toLowerCase().replace(/[^a-z0-9/_-]/g, "");
  const scopePart = cleanScope ? `(${cleanScope})` : "";
  const bang = breaking ? "!" : "";
  return `${emoji}${type}${scopePart}${bang}: `;
}

function buildFooters(opts: GenerateOptions, breaking: boolean): string[] {
  const footers: string[] = [];
  if (breaking) {
    const note = opts.breakingNote.trim() || "Introduces a backwards-incompatible change.";
    footers.push(wrapText(`BREAKING CHANGE: ${note}`, 72));
  }
  if (opts.issueRef.trim()) {
    const raw = opts.issueRef.trim();
    const formatted = /^(closes|fixes|resolves|refs|relates)/i.test(raw)
      ? raw
      : raw.startsWith("#")
      ? `Closes ${raw}`
      : `Refs: ${raw}`;
    footers.push(formatted);
  }
  if (opts.coAuthor.trim()) {
    const co = opts.coAuthor.trim();
    footers.push(/^co-authored-by:/i.test(co) ? co : `Co-authored-by: ${co}`);
  }
  return footers;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?:\.\s+|\n+|;\s*)/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
}

function summarizeDiffSubject(summary: DiffSummary, fallbackText: string): { subject: string; bullets: string[] } {
  if (summary.files.length === 0) {
    const subject = toImperative(fallbackText);
    return { subject: subject || "apply code changes", bullets: [] };
  }

  const bullets: string[] = [];
  for (const f of summary.files.slice(0, 8)) {
    const stat = `(+${f.additions}/-${f.deletions})`;
    const symInfo = f.symbols.length > 0 ? ` — ${f.symbols.slice(0, 3).join(", ")}` : "";
    const verb =
      f.status === "added"
        ? "Add"
        : f.status === "deleted"
        ? "Remove"
        : f.status === "renamed"
        ? "Rename"
        : "Update";
    bullets.push(`- ${verb} \`${f.path}\`${symInfo} ${stat}`);
  }
  if (summary.files.length > 8) {
    bullets.push(`- ...and ${summary.files.length - 8} more files`);
  }

  const primaryFile = summary.files.find((f) => f.category === "code") ?? summary.files[0];
  const fileName = primaryFile.path
    .split("/")
    .pop()
    ?.replace(/\.[a-z0-9]+$/i, "") ?? "module";
  const topSymbols = summary.symbols.slice(0, 2);

  if (summary.smartSubject) {
    return { subject: toImperative(summary.smartSubject), bullets };
  }

  let subject = "";
  if (summary.suggestedType === "docs") {
    subject = `update ${summary.files.length === 1 ? primaryFile.path : "documentation"}`;
  } else if (summary.suggestedType === "test") {
    subject = `add test coverage for ${fileName}`;
  } else if (summary.suggestedType === "perf") {
    subject = topSymbols.length
      ? `optimize ${topSymbols[0]} performance`
      : `optimize ${fileName} rendering and filtering`;
  } else if (summary.suggestedType === "fix") {
    subject = topSymbols.length
      ? `guard and fix ${topSymbols[0]} edge cases`
      : `fix edge-case handling in ${fileName}`;
  } else if (summary.suggestedType === "refactor") {
    subject = topSymbols.length
      ? `refactor ${topSymbols.join(" and ")} in ${fileName}`
      : `refactor ${fileName} structure`;
  } else if (primaryFile.status === "added") {
    subject = topSymbols.length
      ? `add ${topSymbols[0]} in ${fileName}`
      : `add ${fileName}`;
  } else if (topSymbols.length >= 2) {
    subject = `update ${topSymbols[0]} and add ${topSymbols[1]}`;
  } else if (topSymbols.length === 1) {
    subject = `update ${topSymbols[0]} implementation`;
  } else {
    subject =
      summary.files.length === 1
        ? `update ${fileName}`
        : `update ${summary.files.length} files across ${summary.suggestedScopes[0] || "project"}`;
  }

  if (summary.hasTests && summary.suggestedType !== "test") {
    subject = subject.length < 36 ? `${subject} with tests` : subject;
  }

  return { subject: toImperative(subject), bullets };
}

function buildVariants(
  type: CommitType,
  scope: string,
  subjectRaw: string,
  bullets: string[],
  opts: GenerateOptions,
  breaking: boolean
): CommitVariants {
  const plainPrefix = buildPrefix(type, scope, breaking, false);
  const emojiPrefix = buildPrefix(type, scope, breaking, true);
  const maxPlainSubject = Math.max(18, opts.maxLength - plainPrefix.length);
  const maxConciseSubject = Math.max(16, Math.min(50, opts.maxLength) - plainPrefix.length);
  const maxEmojiSubject = Math.max(16, opts.maxLength - emojiPrefix.length);

  const footers = buildFooters(opts, breaking);
  const footerBlock = footers.length > 0 ? `\n\n${footers.join("\n")}` : "";

  const conciseSubject = truncateSubject(
    subjectRaw.split(/\s+(?:with|and|where|while|when|for automatic)\s+/i)[0] || subjectRaw,
    maxConciseSubject
  );
  const standardSubject = truncateSubject(subjectRaw, maxPlainSubject);
  const emojiSubject = truncateSubject(subjectRaw, maxEmojiSubject);

  const concise = `${plainPrefix}${conciseSubject}${breaking && opts.breakingNote.trim() ? `\n\n${footers[0]}` : ""}`;
  const standard = `${plainPrefix}${standardSubject}${
    opts.includeBody && bullets.length > 0 && opts.tone !== "concise"
      ? `\n\n${bullets.slice(0, 3).join("\n")}`
      : ""
  }${footerBlock}`;

  const detailedBodyLines =
    bullets.length > 0
      ? bullets.map((b) => (b.startsWith("- ") ? b : wrapText(`- ${b}`, 72)))
      : [wrapText(`- ${subjectRaw.charAt(0).toUpperCase()}${subjectRaw.slice(1)}`, 72)];

  const detailed = `${plainPrefix}${standardSubject}\n\n${detailedBodyLines.join("\n")}${footerBlock}`;
  const gitmoji = `${emojiPrefix}${emojiSubject}${footerBlock}`;

  return { concise, standard, detailed, gitmoji };
}

function generatePrSummary(opts: GenerateOptions): {
  pr: PrOutput;
  inferredType: CommitType;
  inferredScope: string;
  diffSummary?: DiffSummary;
} {
  const isDiff = looksLikeGitDiff(opts.input);
  const diffSummary = isDiff ? parseGitDiff(opts.input) : undefined;
  const inferredType =
    opts.type === "auto"
      ? diffSummary?.suggestedType ?? inferTypeFromText(opts.input)
      : opts.type;
  const inferredScope =
    opts.scope.trim() || diffSummary?.suggestedScopes[0] || inferScopeFromText(opts.input);
  const breaking = opts.breaking || Boolean(diffSummary?.isBreakingSignal);

  let titleSubject = "";
  let changeLines: string[] = [];

  if (diffSummary && diffSummary.files.length > 0) {
    const { subject, bullets } = summarizeDiffSubject(diffSummary, opts.input);
    titleSubject = subject;
    changeLines = bullets;
  } else {
    const sentences = splitSentences(opts.input);
    titleSubject = toImperative(sentences[0] || opts.input);
    changeLines = sentences.map((s) => `- ${s.replace(/\.+$/, "")}`);
  }

  const prefix = buildPrefix(inferredType, inferredScope, breaking, false);
  const title = `${prefix}${truncateSubject(titleSubject, 68 - prefix.length)}`;

  const labels: string[] = [inferredType];
  if (inferredScope) labels.push(`scope:${inferredScope}`);
  if (breaking) labels.push("breaking-change");
  if (diffSummary?.hasTests) labels.push("has-tests");
  if (diffSummary?.hasDocs) labels.push("documentation");

  const statsLine = diffSummary
    ? `**Scope:** \`${diffSummary.totalFiles}\` file(s) changed (\`+${diffSummary.totalAdditions}\` / \`-${diffSummary.totalDeletions}\`)`
    : `**Type:** \`${inferredType}\`${inferredScope ? ` · **Scope:** \`${inferredScope}\`` : ""}`;

  const risk: PrOutput["risk"] = breaking
    ? "High"
    : diffSummary && diffSummary.totalAdditions + diffSummary.totalDeletions > 120
    ? "Medium"
    : "Low";

  const sections = [
    `## Summary`,
    ``,
    opts.includeGitmoji ? `${COMMIT_TYPE_MAP[inferredType].emoji} ${wrapText(titleSubject.charAt(0).toUpperCase() + titleSubject.slice(1) + ".", 88)}` : wrapText(titleSubject.charAt(0).toUpperCase() + titleSubject.slice(1) + ".", 88),
    ``,
    `${statsLine} · **Risk:** ${risk}`,
    ``,
    `## Changes`,
    ``,
    ...(changeLines.length > 0 ? changeLines : [`- ${titleSubject}`]),
    ``,
    `## Testing`,
    ``,
    `- [${diffSummary?.hasTests ? "x" : " "}] Unit / integration tests added or updated`,
    `- [ ] Verified behavior locally with no console errors`,
    `- [ ] Checked edge cases and responsive states`,
  ];

  if (breaking) {
    sections.push(
      ``,
      `## Breaking Changes`,
      ``,
      `> **Warning:** ${opts.breakingNote.trim() || "Review callers for backwards-incompatible API or behavior changes."}`
    );
  }

  if (opts.issueRef.trim()) {
    sections.push(``, `## Related Issues`, ``, `- ${opts.issueRef.trim()}`);
  }

  return {
    pr: {
      title,
      markdown: sections.join("\n"),
      labels,
      risk,
    },
    inferredType,
    inferredScope,
    diffSummary,
  };
}

function generateChangelog(opts: GenerateOptions): ChangelogOutput {
  const version = opts.versionLabel?.trim() || "vNext";
  const lines = opts.input
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const buckets: Record<string, ChangelogGroup> = {
    breaking: { key: "breaking", title: "Breaking Changes", emoji: "⚠️", items: [] },
    feat: { key: "feat", title: "Features", emoji: "✨", items: [] },
    fix: { key: "fix", title: "Bug Fixes", emoji: "🐛", items: [] },
    perf: { key: "perf", title: "Performance", emoji: "⚡", items: [] },
    refactor: { key: "refactor", title: "Refactors", emoji: "♻️", items: [] },
    docs: { key: "docs", title: "Documentation", emoji: "📝", items: [] },
    test: { key: "test", title: "Tests", emoji: "🧪", items: [] },
    chore: { key: "chore", title: "Chores & Tooling", emoji: "🔧", items: [] },
  };

  let breakingCount = 0;

  for (const raw of lines) {
    const cleaned = raw.replace(/^[-*•]\s*/, "");
    const hashMatch = cleaned.match(/^([0-9a-f]{7,40})\s+(.+)$/i);
    const hash = hashMatch ? hashMatch[1].slice(0, 7) : undefined;
    const msg = hashMatch ? hashMatch[2] : cleaned;
    const noEmoji = msg.replace(/^(\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/u, "");

    const conv = noEmoji.match(/^([a-z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/);
    let type: CommitType = "chore";
    let scope: string | undefined;
    let breaking = false;
    let subject = noEmoji;

    if (conv) {
      const candidate = conv[1].toLowerCase() as CommitType;
      type = COMMIT_TYPE_MAP[candidate] ? candidate : inferTypeFromText(conv[4]);
      scope = conv[2]?.trim();
      breaking = Boolean(conv[3]);
      subject = conv[4].trim();
    } else {
      type = inferTypeFromText(noEmoji);
      scope = inferScopeFromText(noEmoji) || undefined;
      subject = toImperative(noEmoji);
    }

    const item = { hash, scope, subject: subject.replace(/\.+$/, ""), breaking, raw };

    if (breaking) {
      breakingCount += 1;
      buckets.breaking.items.push(item);
    }

    if (type === "feat") buckets.feat.items.push(item);
    else if (type === "fix" || type === "revert") buckets.fix.items.push(item);
    else if (type === "perf") buckets.perf.items.push(item);
    else if (type === "refactor" || type === "style") buckets.refactor.items.push(item);
    else if (type === "docs") buckets.docs.items.push(item);
    else if (type === "test") buckets.test.items.push(item);
    else buckets.chore.items.push(item);
  }

  const groups = Object.values(buckets).filter((g) => g.items.length > 0);
  const today = new Date().toISOString().slice(0, 10);

  const mdLines = [`## ${version} (${today})`, ``];
  for (const g of groups) {
    mdLines.push(`### ${opts.includeGitmoji ? `${g.emoji} ` : ""}${g.title}`);
    mdLines.push(``);
    for (const item of g.items) {
      const scopeMd = item.scope ? `**${item.scope}:** ` : "";
      const hashMd = item.hash ? ` (\`${item.hash}\`)` : "";
      mdLines.push(`- ${scopeMd}${item.subject}${hashMd}`);
    }
    mdLines.push(``);
  }

  return {
    version,
    markdown: mdLines.join("\n").trim(),
    groups,
    totalCommits: lines.length,
    breakingCount,
  };
}

export function generateLocally(opts: GenerateOptions): GenerateResult {
  const now = Date.now();

  if (opts.mode === "changelog") {
    const changelog = generateChangelog(opts);
    return {
      mode: "changelog",
      engine: "local",
      modelUsed: "etch local engine",
      inferredType: "docs",
      inferredScope: "release",
      changelog,
      generatedAt: now,
    };
  }

  if (opts.mode === "pr") {
    const { pr, inferredType, inferredScope, diffSummary } = generatePrSummary(opts);
    return {
      mode: "pr",
      engine: "local",
      modelUsed: "etch local engine",
      inferredType,
      inferredScope,
      pr,
      diffSummary,
      generatedAt: now,
    };
  }

  if (opts.mode === "diff" || looksLikeGitDiff(opts.input)) {
    const diffSummary = parseGitDiff(opts.input);
    const inferredType =
      opts.type === "auto" ? diffSummary.suggestedType : opts.type;
    const inferredScope =
      opts.scope.trim() || diffSummary.suggestedScopes[0] || "";
    const breaking = opts.breaking || diffSummary.isBreakingSignal;
    const { subject, bullets } = summarizeDiffSubject(diffSummary, opts.input);

    return {
      mode: opts.mode,
      engine: "local",
      modelUsed: "etch local engine",
      inferredType,
      inferredScope,
      variants: buildVariants(inferredType, inferredScope, subject, bullets, opts, breaking),
      diffSummary,
      generatedAt: now,
    };
  }

  // Describe mode
  const inferredType =
    opts.type === "auto" ? inferTypeFromText(opts.input) : opts.type;
  const inferredScope =
    opts.scope.trim() || inferScopeFromText(opts.input);
  const sentences = splitSentences(opts.input);
  const primary = toImperative(sentences[0] || opts.input);
  const bullets =
    sentences.length > 1
      ? sentences.map((s) => {
          const clean = toImperative(s);
          return `- ${clean.charAt(0).toUpperCase()}${clean.slice(1)}`;
        })
      : primary.length > 68
      ? primary
          .split(/\s+(?:and|with|plus)\s+/i)
          .filter((p) => p.trim().length > 8)
          .map((p) => `- ${p.trim().charAt(0).toUpperCase()}${p.trim().slice(1)}`)
      : [];

  return {
    mode: "describe",
    engine: "local",
    modelUsed: "etch local engine",
    inferredType,
    inferredScope,
    variants: buildVariants(inferredType, inferredScope, primary, bullets, opts, opts.breaking),
    generatedAt: now,
  };
}
