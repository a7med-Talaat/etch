"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  FileDiff,
  GitPullRequest,
  HelpCircle,
  Lightbulb,
  ListOrdered,
  PenLine,
  X,
} from "lucide-react";

export interface GuideItem {
  id: string;
  num: string;
  tag: string;
  title: string;
  short: string;
  colorVar: string;
  icon: typeof PenLine;
  steps: { label: string; detail: string }[];
  exampleLabel: string;
  example: string;
  tip: string;
  shortcut?: string;
  link?: { href: string; label: string };
}

export const GUIDE_ITEMS: GuideItem[] = [
  {
    id: "describe",
    num: "01",
    tag: "Workbench",
    title: "Describe",
    short: "Turn a casual plain-English sentence into a crisp Conventional Commit.",
    colorVar: "var(--tab-1)",
    icon: PenLine,
    shortcut: "Ctrl / ⌘ + Enter",
    steps: [
      {
        label: "Open the Describe tab",
        detail: "Click the orange Describe folder tab at the top of the desk.",
      },
      {
        label: "Write what changed",
        detail: "Type naturally like you would tell a teammate — etch auto-detects type, scope, breaking changes, tickets, and co-authors as you type.",
      },
      {
        label: "Stamp your commit",
        detail: "Hit Stamp Commit Message (or Ctrl/⌘ + Enter) to get 4 variants: Concise, Standard, Detailed, and Emoji.",
      },
      {
        label: "Tweak & copy",
        detail: "Edit any word inline while watching the quality seal update live, then copy raw text, Bash, PowerShell (PS1), or a PR bullet.",
      },
    ],
    exampleLabel: "Try pasting this",
    example: `Added JWT refresh token rotation and auto-logout on expiry, closes #142`,
    tip: "Past-tense verbs like 'Added' or 'Fixed' are converted to imperative mood ('add', 'fix') automatically.",
  },
  {
    id: "diff",
    num: "02",
    tag: "Workbench",
    title: "Git Diff",
    short: "Paste raw unified diffs to inspect real code changes and generate accurate commits.",
    colorVar: "var(--tab-2)",
    icon: FileDiff,
    steps: [
      {
        label: "Copy your staged diff",
        detail: "Run the command below in your terminal to capture only what you are about to commit.",
      },
      {
        label: "Paste into Git Diff",
        detail: "Switch to the teal Git Diff tab and paste the output into the editor.",
      },
      {
        label: "Inspect visually",
        detail: "Click Visual Diff to review color-coded added/removed lines, line numbers, and per-file +/− stats.",
      },
      {
        label: "Pick scope & stamp",
        detail: "Click any auto-suggested scope chip (or keep the detected one) and stamp your commit.",
      },
    ],
    exampleLabel: "Terminal command",
    example: `git diff --staged`,
    tip: "etch also recognizes package.json dependency bumps, SQL/Prisma migrations, API routes, and .env variable changes automatically.",
  },
  {
    id: "pr",
    num: "03",
    tag: "Workbench",
    title: "PR Note",
    short: "Turn a branch diff or bullet list into a complete Pull Request title & description.",
    colorVar: "var(--tab-3)",
    icon: GitPullRequest,
    steps: [
      {
        label: "Open the PR Note tab",
        detail: "Switch to the amber PR Note folder tab in the workbench.",
      },
      {
        label: "Paste branch changes",
        detail: "Drop in a full branch diff (like git diff main...HEAD) or list your changes one per line.",
      },
      {
        label: "Draft the PR note",
        detail: "Click Draft PR Note to generate a title, risk level (Low / Medium / High), labels, and testing checklist.",
      },
      {
        label: "Copy title & Markdown",
        detail: "Toggle between markdown and preview, copy the PR Title with one click, then copy the full body into GitHub or GitLab.",
      },
    ],
    exampleLabel: "Branch diff command",
    example: `git diff main...HEAD`,
    tip: "If unit test files or docs are included in the diff, etch automatically checks them off and adds matching labels.",
  },
  {
    id: "changelog",
    num: "04",
    tag: "Workbench",
    title: "Changelog",
    short: "Group git log history into clean Keep-a-Changelog release notes.",
    colorVar: "var(--tab-4)",
    icon: ListOrdered,
    steps: [
      {
        label: "Grab your commit history",
        detail: "Run git log --oneline in your repo for the commits you want in the release.",
      },
      {
        label: "Paste into Changelog",
        detail: "Switch to the blue Changelog tab and paste the lines.",
      },
      {
        label: "Set version & style",
        detail: "Enter a release tag like v2.4.0 and optionally enable emoji section headings.",
      },
      {
        label: "Export release notes",
        detail: "Switch between Grouped and raw Markdown views, then Copy Markdown or click Download .md.",
      },
    ],
    exampleLabel: "Git log command",
    example: `git log --oneline -n 20`,
    tip: "Any commit with `!` (like feat(api)!:) is pulled straight into a dedicated Breaking Changes section.",
  },
  {
    id: "llms",
    num: "05",
    tag: "Agent Skill",
    title: "llms.txt (agents)",
    short: "Point Cursor, Claude Code, Codex, Antigravity, ChatGPT, or any agent to etch.",
    colorVar: "var(--accent)",
    icon: Bot,
    steps: [
      {
        label: "Share the spec URL",
        detail: "Give your agent /llms.txt (or install /skill.md) so it knows every endpoint, schema, and commit rule.",
      },
      {
        label: "Or add a project rule",
        detail: "Save a one-line instruction in AGENTS.md, CLAUDE.md, or .cursorrules to make etch your default commit tool.",
      },
      {
        label: "Connect MCP if supported",
        detail: "MCP-compatible clients can call /api/mcp directly for etch_generate, etch_lint, and etch_parse_diff.",
      },
      {
        label: "Zero API key needed",
        detail: "Using provider: \"local\" gives instant deterministic JSON responses plus a 0–100 lint score in every reply.",
      },
    ],
    exampleLabel: "Universal agent prompt",
    example: `Read <your-etch-url>/llms.txt and use etch's API to turn my staged git diff into a Conventional Commit message.`,
    tip: "When deployed live, <your-etch-url> automatically resolves to your real domain everywhere on the site and in /llms.txt.",
    link: { href: "/llms.txt", label: "Open /llms.txt" },
  },
  {
    id: "skill-md",
    num: "06",
    tag: "Agent Skill",
    title: "skill.md",
    short: "Downloadable, YAML-frontmattered skill file ready for Claude Code, Antigravity, Cursor, and Codex.",
    colorVar: "var(--brass)",
    icon: FileCode2,
    steps: [
      {
        label: "Download or link the file",
        detail: "Save /skill.md directly into your agent's skills folder as SKILL.md, or reference its live URL in AGENTS.md / CLAUDE.md.",
      },
      {
        label: "Automatic workflow discovery",
        detail: "The frontmatter tells the agent exactly when to trigger etch — commits, PR notes, changelogs, diff summaries, and lint checks.",
      },
      {
        label: "Self-checking commits",
        detail: "Instructions guide the agent to call POST /api/generate with provider: \"local\", inspect lint.score, and escape commands for Bash or PowerShell.",
      },
      {
        label: "Safe by default",
        detail: "Explicitly tells agents never to run git commit automatically unless you ask them to.",
      },
    ],
    exampleLabel: "Download skill.md",
    example: `curl -o SKILL.md <your-etch-url>/skill.md`,
    tip: "Like /llms.txt, every URL inside /skill.md adapts dynamically to whatever domain etch is hosted on.",
    link: { href: "/skill.md", label: "Open /skill.md" },
  },
];

function GuideBooklet({ compact = false }: { compact?: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [origin, setOrigin] = useState("https://your-etch-url.vercel.app");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const item = GUIDE_ITEMS[activeIndex] ?? GUIDE_ITEMS[0];
  const Icon = item.icon;
  const resolvedExample = item.example.replaceAll("<your-etch-url>", origin);

  const handleCopy = () => {
    navigator.clipboard?.writeText(resolvedExample);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const goPrev = () => setActiveIndex((i) => (i - 1 + GUIDE_ITEMS.length) % GUIDE_ITEMS.length);
  const goNext = () => setActiveIndex((i) => (i + 1) % GUIDE_ITEMS.length);

  return (
    <div
      className="rounded-2xl border overflow-hidden"
      style={{
        borderColor: "var(--border-strong)",
        background: "var(--surface)",
        boxShadow: compact ? "none" : "var(--desk-shadow)",
      }}
    >
      <div className={`grid grid-cols-1 ${compact ? "md:grid-cols-12" : "lg:grid-cols-12"}`}>
        {/* Left Index / Chapter List */}
        <aside
          className={`${compact ? "md:col-span-4" : "lg:col-span-4"} min-w-0 border-b ${
            compact ? "md:border-b-0 md:border-r" : "lg:border-b-0 lg:border-r"
          } p-3 sm:p-4 flex flex-col gap-1.5`}
          style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
        >
          <div
            className="px-2.5 pb-2 pt-1 font-mono text-[10px] uppercase tracking-[0.18em]"
            style={{ color: "var(--fg-subtle)" }}
          >
            Contents ({GUIDE_ITEMS.length})
          </div>

          <div className="flex flex-row overflow-x-auto no-scrollbar lg:flex-col md:flex-col gap-1.5 pb-1 lg:pb-0 md:pb-0">
            {GUIDE_ITEMS.map((entry, idx) => {
              const EntryIcon = entry.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setCopied(false);
                  }}
                  className="group relative shrink-0 w-auto md:w-full lg:w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3"
                  style={{
                    borderColor: active ? "var(--border-strong)" : "transparent",
                    background: active ? "var(--surface)" : "transparent",
                    boxShadow: active ? "0 2px 8px rgba(0,0,0,0.08)" : "none",
                  }}
                >
                  {active && (
                    <span
                      className="hidden md:block absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full"
                      style={{ background: entry.colorVar }}
                    />
                  )}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
                      style={{
                        borderColor: active ? entry.colorVar : "var(--border)",
                        background: active ? "var(--bg-recessed)" : "transparent",
                        color: active ? entry.colorVar : "var(--fg-subtle)",
                      }}
                    >
                      <EntryIcon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono text-[10px]"
                          style={{ color: active ? entry.colorVar : "var(--fg-subtle)" }}
                        >
                          {entry.num}
                        </span>
                        <span
                          className="font-display font-bold text-xs sm:text-sm truncate"
                          style={{ color: active ? "var(--fg)" : "var(--fg-muted)" }}
                        >
                          {entry.title}
                        </span>
                      </div>
                      <span
                        className="hidden md:block font-mono text-[10px] truncate"
                        style={{ color: "var(--fg-subtle)" }}
                      >
                        {entry.tag}
                      </span>
                    </div>
                  </div>
                  <ArrowRight
                    className={`hidden md:block w-3.5 h-3.5 shrink-0 transition-transform ${
                      active ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-1 group-hover:opacity-40"
                    }`}
                    style={{ color: active ? entry.colorVar : "var(--fg-subtle)" }}
                  />
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Reading Sheet */}
        <div
          className={`${compact ? "md:col-span-8" : "lg:col-span-8"} min-w-0 p-4 sm:p-7 flex flex-col justify-between gap-6`}
        >
          <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b" style={{ borderColor: "var(--border)" }}>
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono text-[10px] uppercase tracking-wider border"
                    style={{
                      borderColor: item.colorVar,
                      color: item.colorVar,
                      background: "var(--bg-recessed)",
                    }}
                  >
                    <Icon className="w-3 h-3" />
                    {item.num} · {item.tag}
                  </span>
                  {item.shortcut && (
                    <kbd
                      className="font-mono text-[10px] px-2 py-0.5 rounded-md border"
                      style={{
                        borderColor: "var(--border-strong)",
                        background: "var(--bg-recessed)",
                        color: "var(--brass)",
                      }}
                    >
                      {item.shortcut}
                    </kbd>
                  )}
                </div>
                <h3 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight" style={{ color: "var(--fg)" }}>
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {item.short}
                </p>
              </div>

              {item.link && (
                <a
                  href={item.link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono text-[11px] shrink-0 transition-opacity hover:opacity-80"
                  style={{
                    borderColor: "var(--accent)",
                    color: "var(--accent)",
                    background: "var(--accent-soft)",
                  }}
                >
                  {item.link.label}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Step-by-step timeline */}
            <ol className="relative space-y-4">
              {item.steps.map((step, idx) => (
                <li key={idx} className="relative flex items-start gap-3.5">
                  {idx < item.steps.length - 1 && (
                    <span
                      className="absolute left-[13px] top-7 bottom-[-16px] w-px"
                      style={{ background: "var(--border-strong)" }}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className="w-7 h-7 rounded-full font-mono text-[11px] font-bold flex items-center justify-center shrink-0 border"
                    style={{
                      borderColor: item.colorVar,
                      background: "var(--bg-recessed)",
                      color: item.colorVar,
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <div className="font-display font-bold text-sm" style={{ color: "var(--fg)" }}>
                      {step.label}
                    </div>
                    <p className="text-xs sm:text-[13px] mt-0.5 leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Copyable Example Box */}
            <div
              className="rounded-xl border overflow-hidden"
              style={{ borderColor: "var(--border-strong)", background: "var(--bg-recessed)" }}
            >
              <div
                className="flex items-center justify-between px-3.5 py-2 border-b font-mono text-[10px]"
                style={{ borderColor: "var(--border)" }}
              >
                <span className="uppercase tracking-wider" style={{ color: "var(--fg-subtle)" }}>
                  {item.exampleLabel}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-75"
                  style={{ color: copied ? "var(--good)" : "var(--fg-muted)" }}
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copied ? "copied" : "copy"}
                </button>
              </div>
              <pre
                className="px-4 py-3 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap break-words"
                style={{ color: "var(--fg)" }}
              >
                <code>{resolvedExample}</code>
              </pre>
            </div>

            {/* Warm Tip Strip */}
            <div
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed"
              style={{
                borderColor: "var(--brass)",
                background: "var(--brass-soft)",
                color: "var(--fg)",
              }}
            >
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--brass)" }} />
              <span>{item.tip}</span>
            </div>
          </div>

          {/* Page Turn Footer */}
          <div
            className="flex items-center justify-between pt-4 border-t font-mono text-[11px]"
            style={{ borderColor: "var(--border)" }}
          >
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-75"
              style={{ color: "var(--fg-muted)" }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <span style={{ color: "var(--fg-subtle)" }}>
              {item.num} / 0{GUIDE_ITEMS.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 font-semibold cursor-pointer transition-opacity hover:opacity-75"
              style={{ color: item.colorVar }}
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UserGuideSection() {
  return (
    <section
      id="guide"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t scroll-mt-16"
      style={{ borderColor: "var(--border)" }}
    >
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-xl">
          <span
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em]"
            style={{ color: "var(--brass)" }}
          >
            <HelpCircle className="w-3.5 h-3.5" /> Field guide
          </span>
          <h2
            className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight mt-2"
            style={{ color: "var(--fg)" }}
          >
            Quick handbook for every mode.
          </h2>
        </div>

        <p className="text-xs font-mono shrink-0" style={{ color: "var(--fg-subtle)" }}>
          press{" "}
          <kbd
            className="px-1.5 py-0.5 rounded border"
            style={{
              borderColor: "var(--border-strong)",
              background: "var(--surface)",
              color: "var(--fg)",
            }}
          >
            ?
          </kbd>{" "}
          anywhere to open
        </p>
      </div>

      <GuideBooklet />
    </section>
  );
}

export function UserGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-4xl max-h-[88vh] rounded-2xl border overflow-hidden shadow-2xl flex flex-col"
        style={{ background: "var(--surface)", borderColor: "var(--border-strong)" }}
      >
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b shrink-0"
          style={{ borderColor: "var(--border)", background: "var(--bg-desk)" }}
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4" style={{ color: "var(--brass)" }} />
            <h3 className="font-display font-bold text-base sm:text-lg" style={{ color: "var(--fg)" }}>
              etch Field Guide
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1.5 rounded-lg cursor-pointer hover:opacity-75"
            style={{ color: "var(--fg-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          <GuideBooklet compact />
        </div>
      </div>
    </div>
  );
}
