"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Eye,
  FileDiff,
  GitPullRequest,
  History,
  ListOrdered,
  Loader2,
  PenLine,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from "lucide-react";
import { detectSettingsFromInput, generateLocally } from "@/lib/commit-engine";
import { lintCommitMessage } from "@/lib/commit-linter";
import { looksLikeGitDiff, parseGitDiff } from "@/lib/diff-parser";
import { formatAsPrBullet, formatGitCommand } from "@/lib/formatters";
import {
  COMMIT_TYPES,
  COMMIT_TYPE_MAP,
  COMMON_SCOPES,
  EXAMPLE_PRESETS,
  type ExamplePreset,
} from "@/lib/presets";
import type {
  AiSettings,
  GenerateOptions,
  GenerateResult,
  InputMode,
  SelectableCommitType,
  ToneOption,
  VariantKey,
} from "@/lib/types";
import { DiffViewer } from "./DiffViewer";
import { LintPanel } from "./LintPanel";

interface CommitStudioProps {
  aiSettings: AiSettings;
  onOpenAiSettings: () => void;
  onSaveToHistory: (result: GenerateResult, message: string, inputPreview: string, score?: number) => void;
  onNotify: (msg: string) => void;
  pendingPreset: ExamplePreset | null;
  onPresetConsumed: () => void;
  onOpenHistory: () => void;
  historyCount: number;
}

const MODE_TABS: { id: InputMode; label: string; icon: typeof PenLine; colorVar: string }[] = [
  { id: "describe", label: "Describe", icon: PenLine, colorVar: "var(--tab-1)" },
  { id: "diff", label: "Git Diff", icon: FileDiff, colorVar: "var(--tab-2)" },
  { id: "pr", label: "PR Note", icon: GitPullRequest, colorVar: "var(--tab-3)" },
  { id: "changelog", label: "Changelog", icon: ListOrdered, colorVar: "var(--tab-4)" },
];

const VARIANT_TABS: { key: VariantKey; label: string }[] = [
  { key: "concise", label: "Concise" },
  { key: "standard", label: "Standard" },
  { key: "detailed", label: "Detailed" },
  { key: "gitmoji", label: "Emoji" },
];

const PLACEHOLDERS: Record<InputMode, string> = {
  describe:
    "Tell me what you changed…\ne.g. Fixed race condition in login JWT cookie refresh with Jane <jane@dev.io>, closes #142",
  diff: "Paste your raw `git diff --staged` output here…",
  pr: "Paste a branch diff (`git diff main...HEAD`) or list changes one per line…",
  changelog: "Paste `git log --oneline` commit lines to build grouped release notes…",
};

export function CommitStudio({
  aiSettings,
  onOpenAiSettings,
  onSaveToHistory,
  onNotify,
  pendingPreset,
  onPresetConsumed,
  onOpenHistory,
  historyCount,
}: CommitStudioProps) {
  const [mode, setMode] = useState<InputMode>("describe");
  const [input, setInput] = useState("");
  const [type, setType] = useState<SelectableCommitType>("auto");
  const [scope, setScope] = useState("");
  const [breaking, setBreaking] = useState(false);
  const [breakingNote, setBreakingNote] = useState("");
  const [issueRef, setIssueRef] = useState("");
  const [coAuthor, setCoAuthor] = useState("");
  const [includeBody, setIncludeBody] = useState(true);
  const [includeGitmoji, setIncludeGitmoji] = useState(false);
  const [tone, setTone] = useState<ToneOption>("standard");
  const [maxLength, setMaxLength] = useState<50 | 72 | 100>(72);
  const [versionLabel, setVersionLabel] = useState("v2.4.0");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [diffViewMode, setDiffViewMode] = useState<"raw" | "visual">("raw");
  const [autoDetectedCount, setAutoDetectedCount] = useState(0);
  const [autoSummaryChips, setAutoSummaryChips] = useState<string[]>([]);

  const manualOverridesRef = useRef<Set<string>>(new Set());

  const runLiveDetection = useCallback((nextInput: string, nextMode: InputMode) => {
    if (nextMode === "changelog") {
      setAutoDetectedCount(0);
      setAutoSummaryChips([]);
      return;
    }

    const detected = detectSettingsFromInput(nextInput);
    const manual = manualOverridesRef.current;

    if (!detected) {
      if (!nextInput.trim()) {
        manual.clear();
        setType("auto");
        setScope("");
        setBreaking(false);
        setBreakingNote("");
        setIssueRef("");
        setCoAuthor("");
        setIncludeBody(true);
        setTone("standard");
        setMaxLength(72);
        setAutoDetectedCount(0);
        setAutoSummaryChips([]);
      }
      return;
    }

    const chips: string[] = [];

    if (!manual.has("type")) {
      setType(detected.type);
    }
    if (!manual.has("scope")) {
      setScope(detected.scope);
    }
    if (!manual.has("breaking")) {
      setBreaking(detected.breaking);
      if (detected.breaking) chips.push("breaking !");
    }
    if (!manual.has("breakingNote")) {
      setBreakingNote(detected.breakingNote);
    }
    if (!manual.has("issueRef")) {
      setIssueRef(detected.issueRef);
      if (detected.issueRef) chips.push(detected.issueRef);
    }
    if (!manual.has("coAuthor")) {
      setCoAuthor(detected.coAuthor);
      if (detected.coAuthor) chips.push("co-author");
    }
    if (!manual.has("includeBody")) {
      setIncludeBody(detected.includeBody);
    }
    if (!manual.has("tone")) {
      setTone(detected.tone);
    }
    if (!manual.has("maxLength")) {
      setMaxLength(detected.maxLength);
    }

    if (detected.breaking || detected.issueRef || detected.coAuthor) {
      setShowAdvanced(true);
    }

    setAutoDetectedCount(detected.detectedCount);
    setAutoSummaryChips(chips);
  }, []);

  const resetAutoDetect = useCallback(() => {
    manualOverridesRef.current.clear();
    runLiveDetection(input, mode);
    onNotify("Auto-detected settings refreshed");
  }, [input, mode, runLiveDetection, onNotify]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [activeVariant, setActiveVariant] = useState<VariantKey>("standard");
  const [editedText, setEditedText] = useState("");
  const [prViewMode, setPrViewMode] = useState<"preview" | "markdown">("markdown");
  const [changelogViewMode, setChangelogViewMode] = useState<"grouped" | "markdown">("grouped");
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [friendlyError, setFriendlyError] = useState<string | null>(null);

  const liveDiffSummary = useMemo(() => {
    if (!input.trim()) return null;
    if (mode !== "diff" && mode !== "pr" && !looksLikeGitDiff(input)) return null;
    if (!looksLikeGitDiff(input)) return null;
    return parseGitDiff(input);
  }, [input, mode]);

  const suggestedScopes = useMemo(() => {
    if (liveDiffSummary?.suggestedScopes.length) {
      return [...new Set([...liveDiffSummary.suggestedScopes, ...COMMON_SCOPES])].slice(0, 6);
    }
    return COMMON_SCOPES.slice(0, 5);
  }, [liveDiffSummary]);

  const modePresets = useMemo(
    () => EXAMPLE_PRESETS.filter((p) => p.mode === mode),
    [mode]
  );

  const applyPreset = useCallback(
    (preset: ExamplePreset) => {
      manualOverridesRef.current.clear();
      setMode(preset.mode);
      setInput(preset.input);
      setFriendlyError(null);
      runLiveDetection(preset.input, preset.mode);
      if (preset.type && preset.type !== "auto") setType(preset.type);
      if (preset.scope) setScope(preset.scope);
      if (preset.breaking) {
        setBreaking(true);
        setShowAdvanced(true);
      }
      if (preset.breakingNote) setBreakingNote(preset.breakingNote);
      if (preset.issueRef) {
        setIssueRef(preset.issueRef);
        setShowAdvanced(true);
      }
      if (preset.mode === "diff") setDiffViewMode("visual");
    },
    [runLiveDetection]
  );

  useEffect(() => {
    if (pendingPreset) {
      applyPreset(pendingPreset);
      onPresetConsumed();
    }
  }, [pendingPreset, applyPreset, onPresetConsumed]);

  const currentLint = useMemo(() => {
    if (!editedText.trim() || result?.mode === "pr" || result?.mode === "changelog") {
      return null;
    }
    return lintCommitMessage(editedText, maxLength);
  }, [editedText, maxLength, result?.mode]);

  const handleGenerate = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed) {
      setFriendlyError("Add a short description, git diff, or commit log first.");
      return;
    }

    setFriendlyError(null);
    setIsGenerating(true);

    const options: GenerateOptions = {
      mode,
      input: trimmed,
      type,
      scope,
      breaking,
      breakingNote,
      issueRef,
      coAuthor,
      includeBody,
      includeGitmoji,
      tone,
      maxLength,
      versionLabel,
    };

    try {
      let data: GenerateResult;

      if (aiSettings.provider === "local") {
        await new Promise((r) => setTimeout(r, 95));
        data = generateLocally(options);
      } else {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            options,
            provider: aiSettings.provider,
            apiKey: aiSettings.apiKey,
            model: aiSettings.model,
          }),
        });
        if (!res.ok) throw new Error("API unavailable");
        data = (await res.json()) as GenerateResult;
      }

      setResult(data);
      const nextText =
        data.mode === "pr"
          ? data.pr?.markdown ?? ""
          : data.mode === "changelog"
          ? data.changelog?.markdown ?? ""
          : data.variants?.[activeVariant] ?? data.variants?.standard ?? "";
      setEditedText(nextText);

      const historyMsg =
        data.mode === "pr"
          ? data.pr?.title ?? nextText
          : data.mode === "changelog"
          ? `${data.changelog?.version ?? "vNext"} release notes (${data.changelog?.totalCommits ?? 0} commits)`
          : nextText;

      const score =
        data.mode === "pr" || data.mode === "changelog"
          ? undefined
          : lintCommitMessage(nextText, maxLength).score;

      onSaveToHistory(data, historyMsg, trimmed.slice(0, 120), score);
      if (data.fallbackReason) {
        onNotify("External provider unavailable — used local engine");
      }
    } catch {
      const fallback = generateLocally(options);
      setResult({
        ...fallback,
        fallbackReason: "Remote endpoint unreachable — used the local etch engine instead.",
      });
      const fallbackText =
        fallback.mode === "pr"
          ? fallback.pr?.markdown ?? ""
          : fallback.mode === "changelog"
          ? fallback.changelog?.markdown ?? ""
          : fallback.variants?.[activeVariant] ?? fallback.variants?.standard ?? "";
      setEditedText(fallbackText);
    } finally {
      setIsGenerating(false);
    }
  }, [
    input,
    mode,
    type,
    scope,
    breaking,
    breakingNote,
    issueRef,
    coAuthor,
    includeBody,
    includeGitmoji,
    tone,
    maxLength,
    versionLabel,
    aiSettings,
    activeVariant,
    onSaveToHistory,
    onNotify,
  ]);

  const handleSelectVariant = (key: VariantKey) => {
    setActiveVariant(key);
    if (result?.variants) setEditedText(result.variants[key]);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleGenerate();
    }
  };

  const copyText = (text: string, target: string, toastLabel: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedTarget(target);
    onNotify(toastLabel);
    setTimeout(() => setCopiedTarget(null), 1600);
  };

  const downloadChangelog = () => {
    const content = result?.changelog?.markdown ?? editedText;
    if (!content) return;
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CHANGELOG-${(result?.changelog?.version || "vNext").replace(/[^a-zA-Z0-9._-]/g, "")}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Downloaded CHANGELOG markdown");
  };

  const activeModeMeta = MODE_TABS.find((t) => t.id === mode) ?? MODE_TABS[0];
  const activeTypeMeta = result ? COMMIT_TYPE_MAP[result.inferredType] : null;
  const lineCount = input.trim() ? input.trim().split("\n").length : 0;

  return (
    <div className="relative">
      {/* Top Folder Tabs + Quiet Desk Status */}
      <div className="flex items-end justify-between gap-2 px-0 sm:px-3 -mb-px relative z-10">
        <div
          className="flex items-end gap-1 overflow-x-auto no-scrollbar pb-px w-full md:w-auto"
          role="tablist"
          aria-label="Workbench mode"
        >
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setMode(tab.id);
                  setFriendlyError(null);
                  setDiffViewMode("raw");
                  runLiveDetection(input, tab.id);
                }}
                className="flex-1 md:flex-none justify-center inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-4 rounded-t-xl border border-b-0 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
                style={{
                  paddingTop: active ? "11px" : "8px",
                  paddingBottom: active ? "12px" : "8px",
                  borderColor: active ? "var(--border-strong)" : "var(--border)",
                  background: active ? "var(--surface)" : "var(--bg-recessed)",
                  color: active ? "var(--fg)" : "var(--fg-muted)",
                  borderTopWidth: "3px",
                  borderTopColor: active ? tab.colorVar : "transparent",
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: active ? tab.colorVar : undefined }} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-2 pb-2">
          <button
            type="button"
            onClick={onOpenAiSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-mono text-[11px] cursor-pointer transition-opacity hover:opacity-80"
            style={{
              borderColor: "var(--border-strong)",
              background: "var(--surface)",
              color: "var(--fg-muted)",
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{
                background: aiSettings.provider === "local" ? "var(--good)" : "var(--brass)",
              }}
            />
            {aiSettings.provider === "local" ? "local engine" : `${aiSettings.provider} byok`}
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-mono text-[11px] cursor-pointer transition-opacity hover:opacity-80"
            style={{
              borderColor: "var(--border-strong)",
              background: "var(--surface)",
              color: "var(--fg-muted)",
            }}
          >
            <History className="w-3 h-3" />
            log ({historyCount})
          </button>
        </div>
      </div>

      {/* Main Sculpted Drafting Desk */}
      <div
        className="rounded-b-2xl rounded-t-none md:rounded-tr-2xl border overflow-hidden"
        style={{
          borderColor: "var(--border-strong)",
          background: "var(--surface)",
          boxShadow: "var(--desk-shadow)",
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT: Clean Drafting Pad */}
          <div
            className="lg:col-span-6 min-w-0 p-4 sm:p-6 flex flex-col gap-4 lg:border-r border-b lg:border-b-0"
            style={{ borderColor: "var(--border)" }}
          >
            {/* Unified Editor Frame (top micro-bar + textarea + bottom meta strip) */}
            <div
              className="rounded-2xl border overflow-hidden flex flex-col transition-colors"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--bg-recessed)",
              }}
            >
              {/* Editor Top Bar */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b"
                style={{ borderColor: "var(--border)", background: "var(--bg-desk)" }}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: activeModeMeta.colorVar }}
                  />
                  {modePresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="px-2 py-0.5 rounded-md font-mono text-[10px] border cursor-pointer transition-colors hover:opacity-100 opacity-80"
                      style={{
                        borderColor: "var(--border)",
                        background: "var(--surface)",
                        color: "var(--fg-muted)",
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {(mode === "diff" || liveDiffSummary) && (
                    <div
                      className="inline-flex p-0.5 rounded-lg border"
                      style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
                    >
                      <button
                        type="button"
                        onClick={() => setDiffViewMode("raw")}
                        className="px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer"
                        style={{
                          background: diffViewMode === "raw" ? "var(--surface)" : "transparent",
                          color: diffViewMode === "raw" ? "var(--fg)" : "var(--fg-subtle)",
                        }}
                      >
                        raw
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiffViewMode("visual")}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer"
                        style={{
                          background: diffViewMode === "visual" ? "var(--surface)" : "transparent",
                          color: diffViewMode === "visual" ? "var(--fg)" : "var(--fg-subtle)",
                        }}
                      >
                        <Eye className="w-3 h-3" />
                        diff{liveDiffSummary ? `(${liveDiffSummary.totalFiles})` : ""}
                      </button>
                    </div>
                  )}

                  {input && (
                    <button
                      type="button"
                      onClick={() => {
                        setInput("");
                        setFriendlyError(null);
                        manualOverridesRef.current.clear();
                        runLiveDetection("", mode);
                      }}
                      title="Clear editor"
                      className="inline-flex items-center gap-1 font-mono text-[10px] cursor-pointer hover:opacity-100 opacity-65"
                      style={{ color: "var(--fg-muted)" }}
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Writing Surface or Visual Diff */}
              {diffViewMode === "visual" && liveDiffSummary ? (
                <div className="p-3">
                  <DiffViewer
                    summary={liveDiffSummary}
                    onApplyScope={(s) => {
                      manualOverridesRef.current.add("scope");
                      setScope(s);
                    }}
                    activeScope={scope}
                  />
                </div>
              ) : (
                <textarea
                  value={input}
                  onChange={(e) => {
                    const next = e.target.value;
                    setInput(next);
                    runLiveDetection(next, mode);
                    if (friendlyError) setFriendlyError(null);
                  }}
                  onKeyDown={handleEditorKeyDown}
                  placeholder={PLACEHOLDERS[mode]}
                  rows={mode === "describe" ? 6 : 8}
                  className={`w-full border-0 bg-transparent p-4 text-sm leading-relaxed resize-y focus:outline-none ${
                    mode === "diff" || mode === "changelog" ? "font-mono text-xs" : ""
                  }`}
                  style={{ color: "var(--fg)" }}
                />
              )}

              {/* Editor Footer Micro-Strip */}
              <div
                className="flex items-center justify-between px-3.5 py-1.5 border-t font-mono text-[10px]"
                style={{ borderColor: "var(--border)", color: "var(--fg-subtle)" }}
              >
                <div className="flex items-center gap-2 min-w-0 truncate">
                  {autoDetectedCount > 0 && mode !== "changelog" ? (
                    <>
                      <span className="inline-flex items-center gap-1" style={{ color: "var(--good)" }}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--good)" }} />
                        auto-detected
                      </span>
                      {autoSummaryChips.length > 0 && (
                        <span className="truncate opacity-80">
                          · {autoSummaryChips.join(" · ")}
                        </span>
                      )}
                    </>
                  ) : (
                    <span>{mode === "diff" ? "git diff --staged" : mode === "changelog" ? "git log --oneline" : "plain English"}</span>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {autoDetectedCount > 0 && mode !== "changelog" && (
                    <button
                      type="button"
                      onClick={resetAutoDetect}
                      className="underline underline-offset-2 cursor-pointer hover:opacity-80"
                      style={{ color: "var(--fg-muted)" }}
                    >
                      reset
                    </button>
                  )}
                  <span className="tabular-nums">
                    {input.length}ch · {lineCount}L
                  </span>
                </div>
              </div>
            </div>

            {/* Clean Single-Row Controls */}
            {mode !== "changelog" ? (
              <div className="space-y-3">
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_52px] gap-2">
                  <div className="min-w-0">
                    <label className="block font-mono text-[10px] uppercase tracking-wider mb-1 px-0.5" style={{ color: "var(--fg-subtle)" }}>
                      Type
                    </label>
                    <select
                      value={type}
                      onChange={(e) => {
                        const val = e.target.value as SelectableCommitType;
                        if (val === "auto") {
                          manualOverridesRef.current.delete("type");
                          runLiveDetection(input, mode);
                        } else {
                          manualOverridesRef.current.add("type");
                          setType(val);
                        }
                      }}
                      className="w-full px-2 sm:px-2.5 py-2.5 rounded-xl font-mono text-xs border cursor-pointer"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: "var(--bg-recessed)",
                        color: "var(--fg)",
                      }}
                    >
                      <option value="auto">✨ auto</option>
                      {COMMIT_TYPES.map((t) => (
                        <option key={t.type} value={t.type}>
                          {t.emoji} {t.type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label className="block font-mono text-[10px] uppercase tracking-wider mb-1 px-0.5" style={{ color: "var(--fg-subtle)" }}>
                      Scope
                    </label>
                    <input
                      type="text"
                      value={scope}
                      onChange={(e) => {
                        manualOverridesRef.current.add("scope");
                        setScope(e.target.value);
                      }}
                      placeholder="auto"
                      list="etch-scopes"
                      className="w-full px-2.5 sm:px-3 py-2.5 rounded-xl font-mono text-xs border"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: "var(--bg-recessed)",
                        color: "var(--fg)",
                      }}
                    />
                    <datalist id="etch-scopes">
                      {suggestedScopes.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>

                  <div className="min-w-0">
                    <label className="block font-mono text-[10px] uppercase tracking-wider mb-1 px-0.5 text-center" style={{ color: "var(--fg-subtle)" }}>
                      Break
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        manualOverridesRef.current.add("breaking");
                        setBreaking((b) => !b);
                      }}
                      title="Toggle breaking change (!)"
                      className="w-full py-2.5 rounded-xl font-mono text-xs font-bold border cursor-pointer transition-all"
                      style={{
                        borderColor: breaking ? "var(--accent)" : "var(--border-strong)",
                        background: breaking ? "var(--accent-soft)" : "var(--bg-recessed)",
                        color: breaking ? "var(--accent)" : "var(--fg-muted)",
                      }}
                    >
                      !
                    </button>
                  </div>
                </div>

                {/* Collapsible Extras Summary Strip */}
                <div
                  className="rounded-xl border overflow-hidden"
                  style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
                >
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((s) => !s)}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-[11px] cursor-pointer"
                    style={{ color: "var(--fg-muted)" }}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0 truncate">
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--accent)" }} />
                      <span className="font-medium">Options</span>
                      <span className="font-mono text-[10px] truncate" style={{ color: "var(--fg-subtle)" }}>
                        {tone} · {maxLength}ch{includeBody ? " · body" : ""}
                        {issueRef ? ` · ${issueRef}` : ""}
                        {coAuthor ? " · co-author" : ""}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] shrink-0" style={{ color: "var(--fg-subtle)" }}>
                      {showAdvanced ? "hide" : "edit"}
                    </span>
                  </button>

                  {showAdvanced && (
                    <div
                      className="px-3.5 pb-3.5 pt-3 border-t space-y-2.5"
                      style={{ borderColor: "var(--border)" }}
                    >
                      {/* Quick scope chips live neatly inside options */}
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-mono text-[10px] mr-1" style={{ color: "var(--fg-subtle)" }}>
                          scopes:
                        </span>
                        {suggestedScopes.map((s) => {
                          const active = scope === s;
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                manualOverridesRef.current.add("scope");
                                setScope(active ? "" : s);
                              }}
                              className="px-2 py-0.5 rounded-md font-mono text-[10px] border cursor-pointer"
                              style={{
                                borderColor: active ? "var(--accent)" : "var(--border)",
                                color: active ? "var(--accent)" : "var(--fg-muted)",
                                background: active ? "var(--accent-soft)" : "var(--surface)",
                              }}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>

                      {breaking && (
                        <input
                          type="text"
                          value={breakingNote}
                          onChange={(e) => {
                            manualOverridesRef.current.add("breakingNote");
                            setBreakingNote(e.target.value);
                          }}
                          placeholder="BREAKING CHANGE footer note…"
                          className="w-full px-3 py-2 rounded-lg text-xs border"
                          style={{
                            borderColor: "var(--accent)",
                            background: "var(--surface)",
                            color: "var(--fg)",
                          }}
                        />
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={issueRef}
                          onChange={(e) => {
                            manualOverridesRef.current.add("issueRef");
                            setIssueRef(e.target.value);
                          }}
                          placeholder="Ticket (e.g. Closes #142)"
                          className="w-full px-3 py-1.5 rounded-lg font-mono text-xs border"
                          style={{
                            borderColor: "var(--border)",
                            background: "var(--surface)",
                            color: "var(--fg)",
                          }}
                        />
                        <input
                          type="text"
                          value={coAuthor}
                          onChange={(e) => {
                            manualOverridesRef.current.add("coAuthor");
                            setCoAuthor(e.target.value);
                          }}
                          placeholder="Co-author <a@b.dev>"
                          className="w-full px-3 py-1.5 rounded-lg font-mono text-xs border"
                          style={{
                            borderColor: "var(--border)",
                            background: "var(--surface)",
                            color: "var(--fg)",
                          }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-3 text-[11px]">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer" style={{ color: "var(--fg-muted)" }}>
                            <input
                              type="checkbox"
                              checked={includeBody}
                              onChange={(e) => {
                                manualOverridesRef.current.add("includeBody");
                                setIncludeBody(e.target.checked);
                              }}
                              className="accent-[#d84f28]"
                            />
                            Body
                          </label>
                          <select
                            value={tone}
                            onChange={(e) => {
                              manualOverridesRef.current.add("tone");
                              setTone(e.target.value as ToneOption);
                            }}
                            className="px-2 py-1 rounded-lg border text-[11px] cursor-pointer"
                            style={{
                              borderColor: "var(--border)",
                              background: "var(--surface)",
                              color: "var(--fg)",
                            }}
                          >
                            <option value="concise">Concise</option>
                            <option value="standard">Standard</option>
                            <option value="detailed">Detailed</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-1 font-mono text-[10px]">
                          {([50, 72, 100] as const).map((len) => (
                            <button
                              key={len}
                              type="button"
                              onClick={() => {
                                manualOverridesRef.current.add("maxLength");
                                setMaxLength(len);
                              }}
                              className="px-2 py-1 rounded-lg border cursor-pointer"
                              style={{
                                borderColor: maxLength === len ? "var(--accent)" : "var(--border)",
                                color: maxLength === len ? "var(--accent)" : "var(--fg-muted)",
                                background: maxLength === len ? "var(--accent-soft)" : "var(--surface)",
                              }}
                            >
                              {len}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider mb-1 px-0.5" style={{ color: "var(--fg-subtle)" }}>
                    Version tag
                  </label>
                  <input
                    type="text"
                    value={versionLabel}
                    onChange={(e) => setVersionLabel(e.target.value)}
                    placeholder="v2.4.0"
                    className="w-full px-3 py-2 rounded-xl font-mono text-xs border"
                    style={{
                      borderColor: "var(--border-strong)",
                      background: "var(--bg-recessed)",
                      color: "var(--fg)",
                    }}
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider mb-1 px-0.5" style={{ color: "var(--fg-subtle)" }}>
                    Headings
                  </label>
                  <button
                    type="button"
                    onClick={() => setIncludeGitmoji((g) => !g)}
                    className="w-full py-2 px-3 rounded-xl text-xs font-medium border text-left cursor-pointer"
                    style={{
                      borderColor: includeGitmoji ? "var(--accent)" : "var(--border-strong)",
                      background: "var(--bg-recessed)",
                      color: "var(--fg)",
                    }}
                  >
                    {includeGitmoji ? "✨ Emoji headings on" : "Plain headings"}
                  </button>
                </div>
              </div>
            )}

            {friendlyError && (
              <div
                className="flex items-start gap-2 p-3 rounded-xl border text-xs break-words"
                style={{
                  borderColor: "var(--bad)",
                  background: "var(--bad-soft)",
                  color: "var(--bad)",
                }}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{friendlyError}</span>
              </div>
            )}

            {/* Tactile Primary Action */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !input.trim()}
              className="btn-stamp mt-auto w-full py-3 px-5 rounded-xl font-display font-bold text-sm tracking-tight inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Etching…</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {mode === "pr"
                      ? "Draft PR Note"
                      : mode === "changelog"
                      ? "Build Release Notes"
                      : "Stamp Commit Message"}
                  </span>
                  <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 rounded bg-black/20 font-mono text-[10px] font-normal">
                    ⌘↵
                  </kbd>
                </>
              )}
            </button>
          </div>

          {/* RIGHT: Elevated Printed Output Card */}
          <div
            className="lg:col-span-6 min-w-0 p-4 sm:p-6 flex flex-col gap-4 min-h-[340px] sm:min-h-[390px]"
            style={{ background: "var(--bg-desk)" }}
          >
            {!result ? (
              /* Refined ghost index-card preview so the empty desk feels alive & clear */
              <div className="flex-1 flex flex-col items-center justify-center gap-5 py-6">
                <div
                  className="w-full max-w-md rounded-2xl border p-5 space-y-3 opacity-80"
                  style={{
                    borderColor: "var(--border-strong)",
                    background: "var(--surface)",
                    boxShadow: "var(--card-shadow)",
                  }}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span
                      className="px-2 py-0.5 rounded-full border"
                      style={{ borderColor: "var(--accent)", color: "var(--accent)", background: "var(--accent-soft)" }}
                    >
                      feat(auth)
                    </span>
                    <span style={{ color: "var(--good)" }}>● 100 · A+</span>
                  </div>
                  <div className="font-mono text-sm font-semibold" style={{ color: "var(--fg)" }}>
                    feat(auth): add refresh token rotation
                  </div>
                  <div className="space-y-1.5 font-mono text-[11px]" style={{ color: "var(--fg-subtle)" }}>
                    <div>- Rotate tokens on reuse detection</div>
                    <div>- Clear session on expiry</div>
                  </div>
                  <div className="pt-2 border-t flex items-center justify-between font-mono text-[10px]" style={{ borderColor: "var(--border)", color: "var(--fg-subtle)" }}>
                    <span>Closes #142</span>
                    <span>preview card</span>
                  </div>
                </div>

                <div className="text-center space-y-2">
                  <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
                    Type on the left or load a sample to stamp your real commit card.
                  </p>
                  <button
                    type="button"
                    onClick={() => applyPreset(modePresets[0] ?? EXAMPLE_PRESETS[0])}
                    className="px-4 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-transform hover:-translate-y-0.5"
                    style={{
                      borderColor: "var(--accent)",
                      color: "var(--accent)",
                      background: "var(--accent-soft)",
                    }}
                  >
                    Load a sample
                  </button>
                </div>
              </div>
            ) : (
              <>
                {result.fallbackReason && (
                  <div
                    className="flex items-start gap-2 p-2.5 rounded-xl border text-[11px] break-words"
                    style={{
                      borderColor: "var(--warn)",
                      background: "var(--warn-soft)",
                      color: "var(--warn)",
                    }}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{result.fallbackReason}</span>
                  </div>
                )}

                {/* COMMIT CARD */}
                {result.variants && (
                  <>
                    <div
                      className="rounded-2xl border overflow-hidden flex flex-col"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: "var(--surface)",
                        boxShadow: "var(--card-shadow)",
                      }}
                    >
                      {/* Card Chrome: Variant Switcher + Type Badge */}
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b"
                        style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
                      >
                        <div className="flex items-center gap-1">
                          {VARIANT_TABS.map((v) => {
                            const active = activeVariant === v.key;
                            return (
                              <button
                                key={v.key}
                                type="button"
                                onClick={() => handleSelectVariant(v.key)}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                                style={{
                                  background: active ? "var(--surface)" : "transparent",
                                  color: active ? "var(--fg)" : "var(--fg-muted)",
                                  boxShadow: active ? "0 1px 4px rgba(0,0,0,0.12)" : "none",
                                }}
                              >
                                {v.label}
                              </button>
                            );
                          })}
                        </div>

                        {activeTypeMeta && (
                          <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] border ${activeTypeMeta.badgeClass}`}>
                            {result.inferredType}
                            {result.inferredScope ? `(${result.inferredScope})` : ""}
                          </span>
                        )}
                      </div>

                      {/* Editable Body with subtle colored spine */}
                      <div className="flex">
                        <div
                          className="w-1 shrink-0"
                          style={{ background: activeTypeMeta?.color ?? "var(--accent)" }}
                        />
                        <textarea
                          value={editedText}
                          onChange={(e) => setEditedText(e.target.value)}
                          rows={activeVariant === "detailed" ? 8 : 5}
                          aria-label="Generated commit message"
                          className="w-full border-0 bg-transparent p-4 font-mono text-[13px] leading-[1.65] resize-y focus:outline-none"
                          style={{ color: "var(--fg)" }}
                        />
                      </div>

                      {/* Card Footer */}
                      <div
                        className="flex items-center justify-between px-4 py-1.5 border-t font-mono text-[10px]"
                        style={{ borderColor: "var(--border)", color: "var(--fg-subtle)" }}
                      >
                        <span>{result.modelUsed} · editable</span>
                        {result.diffSummary ? (
                          <span>
                            {result.diffSummary.totalFiles}f · +{result.diffSummary.totalAdditions}/−
                            {result.diffSummary.totalDeletions}
                          </span>
                        ) : (
                          <span>{editedText.split("\n")[0]?.length ?? 0}/{maxLength} ch</span>
                        )}
                      </div>
                    </div>

                    {currentLint && <LintPanel report={currentLint} />}

                    {/* Crisp Copy Row */}
                    <div className="grid grid-cols-3 sm:grid-cols-12 gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(editedText, "raw", "Commit copied!")}
                        className="btn-ink py-2.5 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer col-span-3 sm:col-span-5"
                      >
                        {copiedTarget === "raw" ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy Message
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            formatGitCommand(editedText, "bash"),
                            "bash",
                            "Copied Bash command!"
                          )
                        }
                        className="py-2.5 px-2 rounded-xl font-mono text-[11px] border inline-flex items-center justify-center gap-1 cursor-pointer col-span-1 sm:col-span-3"
                        style={{
                          borderColor: "var(--border-strong)",
                          background: "var(--surface)",
                          color: copiedTarget === "bash" ? "var(--good)" : "var(--fg-muted)",
                        }}
                      >
                        {copiedTarget === "bash" ? <Check className="w-3 h-3" /> : <Terminal className="w-3 h-3" />}
                        Bash
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            formatGitCommand(editedText, "powershell"),
                            "ps",
                            "Copied PowerShell command!"
                          )
                        }
                        className="py-2.5 px-2 rounded-xl font-mono text-[11px] border inline-flex items-center justify-center gap-1 cursor-pointer col-span-1 sm:col-span-2"
                        style={{
                          borderColor: "var(--border-strong)",
                          background: "var(--surface)",
                          color: copiedTarget === "ps" ? "var(--good)" : "var(--fg-muted)",
                        }}
                      >
                        {copiedTarget === "ps" ? <Check className="w-3 h-3" /> : null}
                        PS1
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(formatAsPrBullet(editedText), "bullet", "Copied PR bullet!")
                        }
                        className="py-2.5 px-2 rounded-xl font-mono text-[11px] border inline-flex items-center justify-center gap-1 cursor-pointer col-span-1 sm:col-span-2"
                        title="Copy as Markdown bullet"
                        style={{
                          borderColor: "var(--border-strong)",
                          background: "var(--surface)",
                          color: copiedTarget === "bullet" ? "var(--good)" : "var(--fg-muted)",
                        }}
                      >
                        {copiedTarget === "bullet" ? <Check className="w-3 h-3" /> : "• MD"}
                      </button>
                    </div>
                  </>
                )}

                {/* PR NOTE CARD */}
                {result.pr && (
                  <>
                    <div
                      className="rounded-2xl border overflow-hidden"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: "var(--surface)",
                        boxShadow: "var(--card-shadow)",
                      }}
                    >
                      <div
                        className="p-4 border-b flex items-start justify-between gap-3"
                        style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
                      >
                        <div className="min-w-0 space-y-2">
                          <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--fg-subtle)" }}>
                            PR Title
                          </div>
                          <p className="font-mono text-xs sm:text-sm font-semibold break-words" style={{ color: "var(--fg)" }}>
                            {result.pr.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                            <span
                              className="px-2 py-0.5 rounded-full border"
                              style={{
                                borderColor:
                                  result.pr.risk === "High"
                                    ? "var(--bad)"
                                    : result.pr.risk === "Medium"
                                    ? "var(--warn)"
                                    : "var(--good)",
                                color:
                                  result.pr.risk === "High"
                                    ? "var(--bad)"
                                    : result.pr.risk === "Medium"
                                    ? "var(--warn)"
                                    : "var(--good)",
                              }}
                            >
                              Risk: {result.pr.risk}
                            </span>
                            {result.pr.labels.map((label) => (
                              <span
                                key={label}
                                className="px-2 py-0.5 rounded-full border"
                                style={{ borderColor: "var(--border)", color: "var(--fg-muted)" }}
                              >
                                {label}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(result.pr!.title, "pr-title", "Copied PR title!")}
                          className="p-2 rounded-lg border cursor-pointer shrink-0"
                          style={{
                            borderColor: "var(--border-strong)",
                            background: "var(--surface)",
                            color: copiedTarget === "pr-title" ? "var(--good)" : "var(--fg-muted)",
                          }}
                        >
                          {copiedTarget === "pr-title" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      <div className="flex items-center justify-between px-4 py-2 border-b" style={{ borderColor: "var(--border)" }}>
                        <div className="flex items-center gap-1">
                          {(["markdown", "preview"] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setPrViewMode(m)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize cursor-pointer"
                              style={{
                                background: prViewMode === m ? "var(--accent-soft)" : "transparent",
                                color: prViewMode === m ? "var(--accent)" : "var(--fg-muted)",
                              }}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                        <span className="font-mono text-[10px]" style={{ color: "var(--fg-subtle)" }}>
                          {result.modelUsed}
                        </span>
                      </div>

                      {prViewMode === "markdown" ? (
                        <textarea
                          value={editedText}
                          onChange={(e) => setEditedText(e.target.value)}
                          rows={9}
                          className="w-full border-0 bg-transparent p-4 font-mono text-xs leading-relaxed resize-y focus:outline-none"
                          style={{ color: "var(--fg)" }}
                        />
                      ) : (
                        <div
                          className="p-4 text-xs leading-relaxed whitespace-pre-wrap max-h-[280px] overflow-y-auto"
                          style={{ color: "var(--fg-muted)" }}
                        >
                          {editedText}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => copyText(editedText, "pr-md", "Copied PR markdown!")}
                      className="btn-ink w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedTarget === "pr-md" ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Copied Markdown!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy PR Markdown
                        </>
                      )}
                    </button>
                  </>
                )}

                {/* CHANGELOG CARD */}
                {result.changelog && (
                  <>
                    <div
                      className="rounded-2xl border overflow-hidden"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: "var(--surface)",
                        boxShadow: "var(--card-shadow)",
                      }}
                    >
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b font-mono text-[11px]"
                        style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold" style={{ color: "var(--fg)" }}>
                            {result.changelog.version}
                          </span>
                          <span style={{ color: "var(--fg-muted)" }}>
                            {result.changelog.totalCommits} commits
                          </span>
                          {result.changelog.breakingCount > 0 && (
                            <span style={{ color: "var(--accent)" }}>
                              {result.changelog.breakingCount} breaking
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {(["grouped", "markdown"] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setChangelogViewMode(m)}
                              className="px-2.5 py-1 rounded-lg capitalize cursor-pointer"
                              style={{
                                background: changelogViewMode === m ? "var(--surface)" : "transparent",
                                color: changelogViewMode === m ? "var(--fg)" : "var(--fg-subtle)",
                              }}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>

                      {changelogViewMode === "grouped" ? (
                        <div className="p-4 space-y-4 max-h-[300px] overflow-y-auto">
                          {result.changelog.groups.map((group) => (
                            <div key={group.key} className="space-y-1.5">
                              <h4 className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--fg)" }}>
                                <span>{group.emoji}</span>
                                <span>{group.title}</span>
                                <span className="font-mono text-[10px]" style={{ color: "var(--fg-subtle)" }}>
                                  ({group.items.length})
                                </span>
                              </h4>
                              <ul className="space-y-1 pl-4">
                                {group.items.map((it, idx) => (
                                  <li key={idx} className="text-xs list-disc" style={{ color: "var(--fg-muted)" }}>
                                    {it.scope && (
                                      <span className="font-mono font-semibold mr-1" style={{ color: "var(--accent)" }}>
                                        {it.scope}:
                                      </span>
                                    )}
                                    <span style={{ color: "var(--fg)" }}>{it.subject}</span>
                                    {it.hash && (
                                      <span className="ml-1.5 font-mono text-[10px]" style={{ color: "var(--fg-subtle)" }}>
                                        {it.hash}
                                      </span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <textarea
                          value={editedText}
                          onChange={(e) => setEditedText(e.target.value)}
                          rows={10}
                          className="w-full border-0 bg-transparent p-4 font-mono text-xs leading-relaxed resize-y focus:outline-none"
                          style={{ color: "var(--fg)" }}
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(editedText, "cl-md", "Copied release notes!")}
                        className="btn-ink py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedTarget === "cl-md" ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy Markdown
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={downloadChangelog}
                        className="py-2.5 rounded-xl text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          borderColor: "var(--border-strong)",
                          background: "var(--surface)",
                          color: "var(--fg-muted)",
                        }}
                      >
                        <Download className="w-3.5 h-3.5" /> Download .md
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
