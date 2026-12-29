# etch

> **Turn messy diffs into commits worth reading.**  
> A local-first workbench, HTTP API, and LLM agent skill for crafting Conventional Commits 1.0 messages, inspecting unified git diffs, drafting Pull Request notes, and grouping release changelogs.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](https://www.typescriptlang.org)

---

## Features

- **4 Workbench Modes**
  - **Describe** — Turn plain English into clean Conventional Commits (`Concise`, `Standard`, `Detailed`, `Emoji`).
  - **Git Diff** — Paste unified `git diff --staged` output with a syntax-colored **Visual Diff** reader, per-file `+/-` stats, exported symbol extraction, and rich rules for `package.json` dependency bumps, SQL/Prisma migrations, API routes, and `.env` changes.
  - **PR Note** — Turn branch diffs or bullet lists into PR titles, risk ratings (`Low` / `Medium` / `High`), labels, and testing checklists.
  - **Changelog** — Group `git log --oneline` output into Keep-a-Changelog Markdown with `.md` download.
- **Live Auto-Detection** — Automatically detects `type`, `scope`, breaking changes (`!`), `BREAKING CHANGE:` notes, ticket references (`Closes #142`, `ENG-88`), co-authors, body toggle, tone, and header length limit (`50` / `72` / `100`) as you type — without overwriting manual edits.
- **Stamped Quality Seal (0–100 Linter)** — Real-time Conventional Commits 1.0 validation with inline editing and a visual 50/72-column margin bar.
- **Zero-Key Local Engine + Optional BYOK** — Works immediately offline with zero API keys required. Optionally bring your own **Groq**, **OpenAI**, or **Google Gemini** key (stored locally in your browser or server `.env.local`) with automatic graceful fallback if a provider fails.
- **Built-in Field Guide (`?`)** — Interactive split-page handbook covering every mode and agent skill, accessible anytime with the `?` key.
- **Local Logbook** — Searchable, pinnable browser history with Markdown export.
- **Animated Light / Dark Mode** — Smooth circular ripple transition between Midnight Workshop and Sunlit Studio themes.

---

## Use `etch` as an LLM Agent Skill

Every deployed instance serves dynamic agent discovery endpoints using your live domain:

| Endpoint | Purpose |
| --- | --- |
| `GET /llms.txt` | Universal API reference & rules for any AI agent or chat model |
| `GET /skill.md` | Installable YAML-frontmattered skill file (`SKILL.md`) for Claude Code, Antigravity, Cursor, Codex, etc. |
| `POST /api/generate` | Generate commits / PR notes / changelogs + `detectedSettings` + `lint` report |
| `GET /api/lint?msg=...&max=72` | Standalone Conventional Commits 1.0 validator (`GET` or `POST`) |
| `POST /api/mcp` | JSON-RPC 2.0 MCP endpoint (`etch_generate`, `etch_lint`, `etch_parse_diff`) |

### Quick Agent Prompt

```text
Read https://<your-etch-url>/llms.txt and use etch's API to turn my
staged git diff into a Conventional Commit message (give me both the
raw message and the shell-safe git commit command).
```

### Project Rule (`AGENTS.md` / `CLAUDE.md` / `.cursorrules`)

```text
For git commits, PR notes, and changelogs, follow https://<your-etch-url>/skill.md
and call POST https://<your-etch-url>/api/generate with provider: "local".
```

---

## Getting Started Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npx tsc --noEmit
npm run build
npm run start
```

### Optional Server AI Providers

Copy `.env.example` to `.env.local` and set any provider key if you want server-side AI enabled (otherwise the local engine runs with zero config):

```env
# GROQ_API_KEY=
# GROQ_MODEL=llama-3.1-8b-instant

# OPENAI_API_KEY=
# OPENAI_MODEL=gpt-4o-mini

# GEMINI_API_KEY=
# GEMINI_MODEL=gemini-2.5-flash
```

---

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repo in [Vercel](https://vercel.com/new) (Next.js is auto-detected).
3. Deploy — `/llms.txt`, `/skill.md`, `/api/generate`, `/api/lint`, `/api/mcp`, `/icon.svg`, and `/opengraph-image` all adapt to your live domain automatically.

---

## API Limits & Security

- CORS (`*`) enabled on all API routes for web agents and browser extensions.
- Max input size: `50,000` characters per request.
- Built-in sliding-window rate limits: `120 req/min` (local generate), `20 req/min` (server-key AI), `240 req/min` (lint).

---

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

[MIT](LICENSE) © 2026 a7med-Talaat
