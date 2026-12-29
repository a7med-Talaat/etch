import { COMMIT_TYPES } from "./presets";
import type { LintCheck, LintReport } from "./types";

const VALID_TYPES = new Set(COMMIT_TYPES.map((t) => t.type));

const NON_IMPERATIVE_MAP = new Set([
  "added",
  "adding",
  "fixed",
  "fixing",
  "updated",
  "updating",
  "removed",
  "removing",
  "deleted",
  "deleting",
  "created",
  "creating",
  "changed",
  "changing",
  "refactored",
  "refactoring",
  "improved",
  "improving",
  "implemented",
  "implementing",
  "resolved",
  "resolving",
  "migrated",
  "migrating",
  "optimized",
  "optimizing",
  "cleaned",
  "cleaning",
  "moved",
  "moving",
  "renamed",
  "renaming",
  "switched",
  "switching",
  "introduced",
  "introducing",
  "upgraded",
  "upgrading",
  "replaced",
  "replacing",
  "simplified",
  "simplifying",
]);

export function lintCommitMessage(message: string, maxLength: number = 72): LintReport {
  const trimmed = message.trim();
  const lines = trimmed.split("\n");
  const rawHeader = (lines[0] ?? "").trim();

  // Strip optional leading gitmoji for structural validation
  const headerWithoutEmoji = rawHeader.replace(
    /^(\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/u,
    ""
  );

  const checks: LintCheck[] = [];
  let score = 100;

  const conventionalMatch = headerWithoutEmoji.match(
    /^([a-z]+)(?:\(([^)]*)\))?(!)?:\s*(.*)$/
  );

  if (!conventionalMatch) {
    checks.push({
      id: "format",
      label: "Conventional format",
      severity: "error",
      message: "Expected `type(scope): subject` format.",
    });
    score -= 35;
  } else {
    const [, type, scope, bang, subject] = conventionalMatch;

    if (VALID_TYPES.has(type as typeof COMMIT_TYPES[number]["type"])) {
      checks.push({
        id: "type",
        label: "Valid commit type",
        severity: "pass",
        message: `Type "${type}" matches Conventional Commits 1.0.`,
      });
    } else {
      checks.push({
        id: "type",
        label: "Valid commit type",
        severity: "error",
        message: `"${type}" is not a standard type (use feat, fix, refactor, etc.).`,
      });
      score -= 20;
    }

    if (scope !== undefined) {
      if (/^[a-z0-9][a-z0-9/_-]*$/.test(scope)) {
        checks.push({
          id: "scope",
          label: "Scope syntax",
          severity: "pass",
          message: `Scope "(${scope})" is clean and lowercase.`,
        });
      } else {
        checks.push({
          id: "scope",
          label: "Scope syntax",
          severity: "warn",
          message: "Use lowercase letters, numbers, `-`, `_`, or `/` for scopes.",
        });
        score -= 8;
      }
    }

    if (!subject || subject.trim().length < 3) {
      checks.push({
        id: "subject",
        label: "Clear subject",
        severity: "error",
        message: "Subject line is missing or too short.",
      });
      score -= 25;
    } else {
      const firstWord = subject.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
      if (NON_IMPERATIVE_MAP.has(firstWord)) {
        checks.push({
          id: "imperative",
          label: "Imperative mood",
          severity: "warn",
          message: `Prefer imperative mood over "${firstWord}" (e.g., "add" instead of "added").`,
        });
        score -= 10;
      } else {
        checks.push({
          id: "imperative",
          label: "Imperative mood",
          severity: "pass",
          message: "Uses crisp imperative mood.",
        });
      }

      if (subject.trim().endsWith(".")) {
        checks.push({
          id: "period",
          label: "No trailing period",
          severity: "warn",
          message: "Remove the trailing period from the subject line.",
        });
        score -= 6;
      } else {
        checks.push({
          id: "period",
          label: "No trailing period",
          severity: "pass",
          message: "No trailing period on header.",
        });
      }
    }

    const hasBreakingFooter = /^BREAKING[ -]CHANGE:/m.test(trimmed);
    if (bang && !hasBreakingFooter) {
      checks.push({
        id: "breaking",
        label: "Breaking change note",
        severity: "warn",
        message: "Add a `BREAKING CHANGE:` footer explaining the migration impact.",
      });
      score -= 6;
    } else if (bang || hasBreakingFooter) {
      checks.push({
        id: "breaking",
        label: "Breaking change note",
        severity: "pass",
        message: "Breaking change clearly flagged.",
      });
    }
  }

  const headerLength = headerWithoutEmoji.length;
  if (headerLength > maxLength) {
    checks.push({
      id: "length",
      label: `Header length (${headerLength}/${maxLength})`,
      severity: "error",
      message: `Exceeds your ${maxLength}-char limit by ${headerLength - maxLength} chars.`,
    });
    score -= 14;
  } else if (headerLength > 50 && maxLength > 50) {
    checks.push({
      id: "length",
      label: `Header length (${headerLength}/${maxLength})`,
      severity: "pass",
      message: `Fits within ${maxLength} chars (50 chars is ideal for Git log).`,
    });
  } else {
    checks.push({
      id: "length",
      label: `Header length (${headerLength}/${maxLength})`,
      severity: "pass",
      message: "Ideal length — displays cleanly across GitHub & terminals.",
    });
  }

  if (lines.length > 1) {
    if ((lines[1] ?? "").trim() !== "") {
      checks.push({
        id: "blank-line",
        label: "Body separator",
        severity: "warn",
        message: "Keep a blank line between the header and commit body.",
      });
      score -= 8;
    } else {
      checks.push({
        id: "blank-line",
        label: "Body separator",
        severity: "pass",
        message: "Blank line separates header from body.",
      });
    }
  }

  const clamped = Math.max(0, Math.min(100, score));
  const grade =
    clamped >= 96
      ? "A+"
      : clamped >= 88
      ? "A"
      : clamped >= 75
      ? "B"
      : clamped >= 60
      ? "C"
      : "D";

  return {
    score: clamped,
    grade,
    headerLength,
    maxLength,
    checks,
    hasBreakingFooter: /^BREAKING[ -]CHANGE:/m.test(trimmed),
  };
}
