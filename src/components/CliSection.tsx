"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";

export function CliSection({ onNotify }: { onNotify: (msg: string) => void }) {
  const [origin, setOrigin] = useState("https://your-etch-url.vercel.app");
  const [activeId, setActiveId] = useState("universal");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const snippets = useMemo(
    () => [
      {
        id: "universal",
        label: "universal prompt",
        title: "Use etch as a skill in any AI agent",
        description:
          "Paste this into Cursor, Claude Code, Codex, Antigravity, Windsurf, ChatGPT, or Gemini — it reads `/llms.txt` and uses etch automatically.",
        code: `Read ${origin}/llms.txt and use etch's API to turn my
staged git diff into a Conventional Commit message (give me both the
raw message and the shell-safe git commit command).`,
      },
      {
        id: "skill",
        label: "skill.md",
        title: "Install etch as a reusable agent skill",
        description:
          "Download `/skill.md` straight into your agent's skills directory, or reference it from `AGENTS.md`, `CLAUDE.md`, or `.cursorrules`.",
        code: `# Rule for AGENTS.md / CLAUDE.md / .cursorrules
For git commits, PR notes, and changelogs, follow ${origin}/skill.md
and call POST ${origin}/api/generate with provider: "local".

# Download the skill file directly
curl -o SKILL.md ${origin}/skill.md`,
      },
      {
        id: "mcp",
        label: "api/mcp",
        title: "Connect MCP-compatible agents directly",
        description:
          "JSON-RPC 2.0 MCP endpoint exposing `etch_generate`, `etch_lint`, and `etch_parse_diff`.",
        code: `curl -X POST ${origin}/api/mcp \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list"
  }'`,
      },
      {
        id: "api",
        label: "api & lint",
        title: "Call /api/generate or /api/lint directly",
        description:
          "Returns commit variants, auto-detected settings, and a 0–100 lint score in one response.",
        code: `# Generate + auto-detect + lint
curl -X POST ${origin}/api/generate \\
  -H "Content-Type: application/json" \\
  -d '{"provider":"local","options":{"mode":"describe","input":"Fixed race condition in login JWT refresh, closes #142"}}'

# Standalone lint check
curl "${origin}/api/lint?msg=feat(auth):%20add%20login&max=72"`,
      },
    ],
    [origin]
  );

  const snippet = snippets.find((s) => s.id === activeId) ?? snippets[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet.code);
    setCopied(true);
    onNotify(`Copied ${snippet.label}`);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section
      id="agents"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-t scroll-mt-16"
      style={{ borderColor: "var(--border)" }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-4 min-w-0 space-y-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--teal)" }}>
            LLM Agent Skill
          </div>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl leading-[1.08] tracking-tight" style={{ color: "var(--fg)" }}>
            Built as a skill for any agent.
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
            Point any AI agent to <code className="font-mono">/llms.txt</code>, install <code className="font-mono">/skill.md</code>, or hook up <code className="font-mono">/api/mcp</code>.
          </p>

          <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
            <a
              href="/llms.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:opacity-80"
              style={{ color: "var(--accent)" }}
            >
              /llms.txt <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/skill.md"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:opacity-80"
              style={{ color: "var(--brass)" }}
            >
              /skill.md <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/api/mcp"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:opacity-80"
              style={{ color: "var(--teal)" }}
            >
              /api/mcp <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div
          className="lg:col-span-8 min-w-0 rounded-2xl border overflow-hidden"
          style={{
            borderColor: "var(--border-strong)",
            background: "var(--surface)",
            boxShadow: "var(--card-shadow)",
          }}
        >
          <div
            className="flex flex-wrap items-center justify-between border-b"
            style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
          >
            <div className="flex items-center overflow-x-auto no-scrollbar">
              {snippets.map((s) => {
                const active = s.id === activeId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveId(s.id)}
                    className="relative px-4 py-3 font-mono text-[11px] whitespace-nowrap cursor-pointer border-r"
                    style={{
                      borderColor: "var(--border)",
                      color: active ? "var(--fg)" : "var(--fg-subtle)",
                      background: active ? "var(--bg-sheet)" : "transparent",
                    }}
                  >
                    {s.label}
                    {active && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-[2px]"
                        style={{ background: "var(--accent)" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2.5 font-mono text-[11px] inline-flex items-center gap-1.5 cursor-pointer hover:opacity-75"
              style={{ color: copied ? "var(--good)" : "var(--fg-muted)" }}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "copied" : "copy"}</span>
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-base font-medium" style={{ color: "var(--fg)" }}>
                {snippet.title}
              </h3>
              <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
                {snippet.description}
              </p>
            </div>
            <pre
              className="rounded-xl border p-4 font-mono text-xs leading-[1.7] overflow-x-auto"
              style={{
                borderColor: "var(--border)",
                background: "var(--bg-recessed)",
                color: "var(--fg)",
              }}
            >
              <code>{snippet.code}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
