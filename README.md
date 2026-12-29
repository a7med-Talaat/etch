<div align="center">

<img src="./src/app/icon.svg" width="68" height="68" alt="etch logo" />

# etch

**Turn messy diffs into commits worth reading.**

A local-first workbench, HTTP/MCP API, and LLM agent skill for crafting Conventional Commits 1.0 messages, inspecting unified git diffs, drafting Pull Request notes, and grouping release changelogs — **zero API key required**.

[![License: MIT](https://img.shields.io/badge/license-MIT-f06b43.svg)](./LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-111110.svg?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Zero API Key](https://img.shields.io/badge/local_engine-zero_API_key-5db896.svg)](#-why-etch)
[![GitHub Stars](https://img.shields.io/github/stars/a7med-Talaat/etch?style=flat&color=f5b841)](https://github.com/a7med-Talaat/etch/stargazers)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-5db896.svg)](./CONTRIBUTING.md)

[Why etch](#-why-etch) · [Features](#-features) · [Agent Skill](#-use-etch-as-an-llm-agent-skill) · [API](#-api-reference) · [Quick Start](#-quick-start) · [Contributing](#-contributing)

<br />

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fa7med-Talaat%2Fetch)

</div>

---

## Before & After

```text
Input  ▸ Fixed race condition in login JWT cookie refresh with Jane <jane@dev.io>, closes #142

Auto   ▸ type: fix · scope: auth · co-author: Jane <jane@dev.io> · ticket: Closes #142 · margin: 72ch

Output ▸ fix(auth): fix race condition in login JWT cookie refresh

         Closes #142
         Co-authored-by: Jane <jane@dev.io>

Seal   ▸ 100 / 100 · A+  (imperative ✓  scope ✓  length ✓  no trailing period ✓)
```

---

## ✨ Why `etch`?

Most commit generators break the second a free LLM model is deprecated or rate-limited. **etch** takes a different approach:

- **Works immediately with zero config** — Ships with a deterministic TypeScript diff parser and commit synthesizer that runs 100% locally with no signup, no API key, and no hosting bill.
- **Never goes down with BYOK** — Optionally connect **Groq**, **OpenAI**, or **Google Gemini** (in-browser or via `.env.local`). If an external model times out, returns 404, or hits a rate limit, `etch` falls back cleanly to the local engine instead of dumping raw errors.
- **Built for humans *and* agents** — Use the visual drafting desk in your browser, or hand `/llms.txt`, `/skill.md`, or `/api/mcp` directly to your favorite coding agent.
- **Private by default** — Your local logbook and BYOK keys live strictly in browser `localStorage`.

---

## 🧰 Features

| Area | What you get |
| --- | --- |
| **Describe** | Plain-English input → 4 Conventional Commit variants (`Concise`, `Standard`, `Detailed`, `Emoji`). |
| **Git Diff** | Multi-file unified diff parser with a syntax-colored **Visual Diff** reader, `+/-` line counts, exported symbol extraction, and smart rules for `package.json` dependency bumps, SQL/Prisma migrations, API routes, and `.env` changes. |
| **PR Note** | Turns branch diffs or bullet lists into a PR title, risk rating (`Low` / `Medium` / `High`), labels, summary, changes list, and testing checklist. |
| **Changelog** | Parses `git log --oneline` history into grouped Keep-a-Changelog Markdown with one-click `.md` download. |
| **Live Auto-Detection** | Detects `type`, `scope`, breaking changes (`!`), `BREAKING CHANGE:` notes, issue refs (`Closes #142`, `ENG-88`), co-authors, body toggle, tone, and header limit (`50` / `72` / `100`) as you type — **while respecting manual overrides**. |
| **Stamped Quality Seal** | Inline-editable commit card paired with a live `0–100` Conventional Commits 1.0 linter (`A+`–`D`) and a 50/72-column margin bar. |
| **Shell-Safe Copy** | One-click copy for raw message, escaped **Bash** `git commit -m`, **PowerShell (`PS1`)** syntax, or a Markdown PR bullet (`• MD`). |
| **Field Guide (`?`)** | Interactive split-page handbook for every mode and agent skill — press `?` anywhere outside inputs. |
| **Local Logbook** | Searchable, pinnable browser history with one-click Markdown export. |
| **Animated Themes** | Smooth Sun ↔ Moon toggle with a circular View Transitions ripple between Midnight Workshop (dark) and Sunlit Studio (light). |

---

## 🤖 Use `etch` as an LLM Agent Skill

Every deployed instance dynamically renders its agent discovery files using the live request domain — zero hardcoded `localhost` URLs.

| Endpoint | Purpose |
| --- | --- |
| `GET /llms.txt` | Universal API spec, examples, and Conventional Commits rules for any agent or chat model |
| `GET /skill.md` | Installable YAML-frontmattered `SKILL.md` for Claude Code, Antigravity, Cursor, Codex, etc. |
| `POST /api/generate` | Generate commits, PR notes, or changelogs + `detectedSettings` + `lint` report |
| `GET /api/lint?msg=...&max=72` | Standalone Conventional Commits 1.0 validator (`GET` or `POST`) |
| `POST /api/mcp` | JSON-RPC 2.0 MCP endpoint (`etch_generate`, `etch_lint`, `etch_parse_diff`) |

### 1. Universal Prompt (any agent or chat)

```text
Read https://<your-etch-url>/llms.txt and use etch's API to turn my
staged git diff into a Conventional Commit message (give me both the
raw message and the shell-safe git commit command).
```

### 2. Persistent Rule (`AGENTS.md`, `CLAUDE.md`, or `.cursorrules`)

```text
For git commits, PR notes, and changelogs, follow https://<your-etch-url>/skill.md
and call POST https://<your-etch-url>/api/generate with provider: "local".
```

### 3. Download as a Skill File

```bash
curl -o SKILL.md https://<your-etch-url>/skill.md
```

---

## 🔌 API Reference

### `POST /api/generate`

```bash
curl -X POST https://<your-etch-url>/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "local",
    "options": {
      "mode": "describe",
      "input": "Fixed race condition in login JWT refresh, closes #142"
    }
  }'
```

**PowerShell:**

```powershell
$body = @{
  provider = "local"
  options = @{
    mode = "describe"
    input = "Fixed race condition in login JWT refresh, closes #142"
  }
} | ConvertTo-Json -Depth 4

Invoke-RestMethod -Uri "https://<your-etch-url>/api/generate" `
  -Method Post -ContentType "application/json" -Body $body
```

Returns `variants` (or `pr` / `changelog`), `diffSummary`, `detectedSettings`, and `lint` (`score`, `grade`, `headerLength`, `checks`, `hasBreakingFooter`).

### `GET /api/lint`

```bash
curl "https://<your-etch-url>/api/lint?msg=feat(auth):%20add%20token%20rotation&max=72"
```

### `POST /api/mcp`

```bash
curl -X POST https://<your-etch-url>/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Exposes three MCP tools over plain HTTP JSON-RPC 2.0: `etch_generate`, `etch_lint`, and `etch_parse_diff`.

### Limits & Security

- **CORS:** `Access-Control-Allow-Origin: *` on all API routes (`GET`, `POST`, `OPTIONS`).
- **Max input size:** `50,000` characters per request (`413` above limit).
- **Rate limits** (sliding window, per IP): `120 req/min` local generate · `20 req/min` server-key AI · `240 req/min` lint.
- **Validation:** Strict checks on `provider`, `mode`, `type`, `tone`, and `maxLength`.

---

## 🚀 Quick Start

**Prerequisites:** Node.js 20+ and npm.

```bash
# Clone the repo
git clone https://github.com/a7med-Talaat/etch.git
cd etch

# Install dependencies
npm install

# Run the dev server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npx tsc --noEmit
npm run build
npm run start
```

### Optional AI Providers (`.env.local`)

Everything works out of the box with no env vars. If you want server-side AI enabled as well, copy `.env.example` to `.env.local`:

```env
# GROQ_API_KEY=
# GROQ_MODEL=llama-3.1-8b-instant

# OPENAI_API_KEY=
# OPENAI_MODEL=gpt-4o-mini

# GEMINI_API_KEY=
# GEMINI_MODEL=gemini-2.5-flash
```

---

## 🗂 Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── generate/route.ts   # Main generation API (CORS, validation, rate limit, BYOK fallback)
│   │   ├── lint/route.ts       # Standalone Conventional Commits validator
│   │   └── mcp/route.ts        # JSON-RPC 2.0 MCP server
│   ├── llms.txt/route.ts       # Dynamic /llms.txt generator
│   ├── skill.md/route.ts       # Dynamic installable /skill.md
│   ├── icon.svg                # Adaptive vector favicon
│   ├── opengraph-image.tsx     # Dynamic 1200×630 social preview card
│   ├── globals.css             # Theme tokens & View Transitions ripple
│   ├── layout.tsx              # Fonts & metadata
│   └── page.tsx                # Entry page
├── components/
│   ├── EtchApp.tsx             # Page shell, header, footer, modals, toast
│   ├── CommitStudio.tsx        # 4-mode drafting desk & live auto-detect
│   ├── DiffViewer.tsx          # Syntax-colored unified diff reader
│   ├── LintPanel.tsx           # Circular 0–100 quality seal & margin bar
│   ├── UserGuide.tsx           # Split-page Field Guide & `?` modal
│   ├── CliSection.tsx          # Agent skill & API copy snippets
│   ├── HistoryDrawer.tsx       # Searchable local logbook
│   ├── AiSettingsModal.tsx     # Local vs BYOK engine config
│   ├── ThemeToggle.tsx         # Animated Sun ↔ Moon switch
│   └── Logo.tsx                # Vector stamp-plate brand mark
└── lib/
    ├── commit-engine.ts        # Deterministic synthesizer & live settings detector
    ├── diff-parser.ts          # Unified diff parser + deps/db/api/env rules
    ├── commit-linter.ts        # Conventional Commits 1.0 scorer
    ├── formatters.ts           # Bash/PowerShell escaping & Markdown export
    ├── http.ts                 # Dynamic origin, CORS headers, rate limiter
    ├── presets.ts              # Commit types, scopes, samples, provider defaults
    └── types.ts                # Shared TypeScript definitions
```

---

## 🤝 Contributing

Contributions, bug reports, and new diff heuristics are warmly welcome!  
Check out [CONTRIBUTING.md](./CONTRIBUTING.md) for development setup and PR guidelines.

## 📄 License

[MIT](./LICENSE) © 2026 [a7med-Talaat](https://github.com/a7med-Talaat)

---

<div align="center">
  <sub>If <strong>etch</strong> saves you from writing one more <code>git commit -m "fix stuff"</code>, consider giving it a ⭐</sub>
</div>
