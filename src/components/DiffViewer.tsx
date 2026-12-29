"use client";

import { AlertTriangle, FileCode2, FileMinus2, FilePlus2, GitCompareArrows } from "lucide-react";
import type { DiffSummary } from "@/lib/types";

interface DiffViewerProps {
  summary: DiffSummary;
  onApplyScope: (scope: string) => void;
  activeScope: string;
}

export function DiffViewer({ summary, onApplyScope, activeScope }: DiffViewerProps) {
  if (summary.files.length === 0) {
    return (
      <div className="p-6 text-center text-xs font-mono" style={{ color: "var(--fg-subtle)" }}>
        Paste a unified <code style={{ color: "var(--fg)" }}>git diff</code> to inspect files and line counts.
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
      <div
        className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b font-mono text-[11px]"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-2.5">
          <span className="font-medium" style={{ color: "var(--fg)" }}>
            {summary.totalFiles} {summary.totalFiles === 1 ? "file" : "files"}
          </span>
          <span style={{ color: "var(--good)" }}>+{summary.totalAdditions}</span>
          <span style={{ color: "var(--bad)" }}>−{summary.totalDeletions}</span>
          {summary.isBreakingSignal && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] border"
              style={{
                borderColor: "var(--warn)",
                color: "var(--warn)",
                background: "var(--warn-soft)",
              }}
            >
              <AlertTriangle className="w-3 h-3" /> breaking?
            </span>
          )}
        </div>

        {summary.suggestedScopes.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px]" style={{ color: "var(--fg-subtle)" }}>
              scope:
            </span>
            {summary.suggestedScopes.map((scope) => {
              const selected = activeScope === scope;
              return (
                <button
                  key={scope}
                  type="button"
                  onClick={() => onApplyScope(scope)}
                  className="px-1.5 py-0.5 text-[10px] border transition-colors cursor-pointer"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--border)",
                    color: selected ? "var(--accent)" : "var(--fg-muted)",
                    background: selected ? "var(--accent-soft)" : "transparent",
                  }}
                >
                  {scope}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {summary.files.map((file) => {
        const Icon =
          file.status === "added"
            ? FilePlus2
            : file.status === "deleted"
            ? FileMinus2
            : file.status === "renamed"
            ? GitCompareArrows
            : FileCode2;

        const iconColor =
          file.status === "added"
            ? "var(--good)"
            : file.status === "deleted"
            ? "var(--bad)"
            : "var(--fg-muted)";

        return (
          <div
            key={file.path}
            className="rounded-xl border overflow-hidden"
            style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
          >
            <div
              className="flex items-center justify-between gap-2 px-3 py-1.5 border-b font-mono text-[11px]"
              style={{ borderColor: "var(--border)", background: "var(--bg-sheet)" }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: iconColor }} />
                <span className="truncate" style={{ color: "var(--fg)" }}>
                  {file.path}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span style={{ color: "var(--good)" }}>+{file.additions}</span>
                <span style={{ color: "var(--bad)" }}>−{file.deletions}</span>
              </div>
            </div>

            <div className="font-mono text-[11px] leading-[1.6] overflow-x-auto">
              {file.lines
                .filter((l) => l.kind !== "meta")
                .slice(0, 28)
                .map((line, i) => {
                  const bg =
                    line.kind === "add"
                      ? "var(--diff-add-bg)"
                      : line.kind === "del"
                      ? "var(--diff-del-bg)"
                      : line.kind === "hunk"
                      ? "var(--accent-soft)"
                      : "transparent";
                  const fg =
                    line.kind === "add"
                      ? "var(--diff-add-fg)"
                      : line.kind === "del"
                      ? "var(--diff-del-fg)"
                      : line.kind === "hunk"
                      ? "var(--accent)"
                      : "var(--fg-muted)";
                  return (
                    <div
                      key={i}
                      className="flex gap-2 px-3 whitespace-pre"
                      style={{ background: bg, color: fg }}
                    >
                      <span
                        className="w-7 text-right select-none shrink-0"
                        style={{ color: "var(--fg-subtle)" }}
                      >
                        {line.kind === "add"
                          ? line.newLine ?? ""
                          : line.kind === "del"
                          ? line.oldLine ?? ""
                          : line.kind === "hunk"
                          ? "@@"
                          : line.newLine ?? line.oldLine ?? ""}
                      </span>
                      <span className="select-none w-3 shrink-0 opacity-75">
                        {line.kind === "add" ? "+" : line.kind === "del" ? "−" : " "}
                      </span>
                      <span>{line.content}</span>
                    </div>
                  );
                })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
