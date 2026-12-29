"use client";

import { useState } from "react";
import { AlertTriangle, Check, ChevronDown, ChevronUp, X } from "lucide-react";
import type { LintReport } from "@/lib/types";

interface LintPanelProps {
  report: LintReport;
}

export function LintPanel({ report }: LintPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const pct = Math.min(100, Math.round((report.headerLength / Math.max(1, report.maxLength)) * 100));
  const barColor =
    report.headerLength > report.maxLength
      ? "var(--bad)"
      : report.headerLength > 50
      ? "var(--warn)"
      : "var(--good)";

  const scoreColor =
    report.score >= 90 ? "var(--good)" : report.score >= 75 ? "var(--warn)" : "var(--bad)";

  const issuesCount = report.checks.filter((c) => c.severity !== "pass").length;

  return (
    <div
      className="rounded-xl border p-3.5 space-y-3"
      style={{ borderColor: "var(--border-strong)", background: "var(--bg-sheet)" }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Playful rubber-stamp quality seal */}
          <div
            className="w-11 h-11 rounded-full border-2 border-dashed flex flex-col items-center justify-center shrink-0 -rotate-6 font-mono leading-none"
            style={{
              borderColor: scoreColor,
              color: scoreColor,
              background: "var(--bg-recessed)",
            }}
          >
            <span className="text-xs font-bold tabular-nums">{report.score}</span>
            <span className="text-[9px] font-semibold mt-0.5">{report.grade}</span>
          </div>

          <div className="min-w-0">
            <div className="text-xs font-semibold" style={{ color: "var(--fg)" }}>
              {issuesCount === 0
                ? "Ready to stamp!"
                : `${issuesCount} quick ${issuesCount === 1 ? "tweak" : "tweaks"}`}
            </div>
            <div className="font-mono text-[10px] mt-0.5" style={{ color: "var(--fg-subtle)" }}>
              {report.headerLength}/{report.maxLength} chars on header line
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-mono text-[10px] cursor-pointer transition-colors hover:opacity-80 shrink-0"
          style={{
            borderColor: "var(--border)",
            background: "var(--bg-recessed)",
            color: "var(--fg-muted)",
          }}
        >
          <span>{expanded ? "hide" : "inspect"}</span>
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* Tactile brass-tick margin ruler */}
      <div className="relative h-2 rounded-full overflow-hidden" style={{ background: "var(--bg-recessed)" }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: barColor }}
        />
        {report.maxLength > 50 && (
          <div
            className="absolute top-0 bottom-0 w-0.5"
            style={{
              left: `${Math.round((50 / report.maxLength) * 100)}%`,
              background: "var(--fg)",
              opacity: 0.35,
            }}
            title="50-character sweet spot"
          />
        )}
      </div>

      {expanded && (
        <div
          className="pt-2.5 border-t space-y-2"
          style={{ borderColor: "var(--border)" }}
        >
          {report.checks.map((check) => {
            const Icon =
              check.severity === "pass"
                ? Check
                : check.severity === "warn"
                ? AlertTriangle
                : X;
            const color =
              check.severity === "pass"
                ? "var(--good)"
                : check.severity === "warn"
                ? "var(--warn)"
                : "var(--bad)";
            return (
              <div key={check.id} className="flex items-start gap-2 text-xs">
                <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color }} />
                <div className="min-w-0 leading-snug">
                  <span className="font-semibold" style={{ color: "var(--fg)" }}>
                    {check.label}:
                  </span>{" "}
                  <span style={{ color: "var(--fg-muted)" }}>{check.message}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
