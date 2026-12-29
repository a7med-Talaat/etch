<div align="center">

<img src="./src/app/icon.svg" width="72" height="72" alt="etch logo" />

# etch

**Turn messy diffs into commits worth reading.**

A free, local-first commit workbench and AI agent skill — no signup, no API key required.

[![Live Site](https://img.shields.io/badge/live-etchdesk.vercel.app-d84f28.svg)](https://etchdesk.vercel.app/)
[![License: MIT](https://img.shields.io/badge/license-MIT-f06b43.svg)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-5db896.svg)](./CONTRIBUTING.md)
[![Issues](https://img.shields.io/github/issues/a7med-Talaat/etch?color=f5b841)](https://github.com/a7med-Talaat/etch/issues)

<p align="center">
  <a href="https://trustopensourcealternative.com/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://trustopensourcealternative.com/badge/gh/a7med-Talaat/etch-dark.svg" />
      <img alt="etch Trust Audited Open Source" src="https://trustopensourcealternative.com/badge/gh/a7med-Talaat/etch.svg" width="292" height="66" />
    </picture>
  </a>
</p>

**[Live Site](https://etchdesk.vercel.app/)** · [What is etch?](#what-is-etch) · [What it makes](#what-it-makes) · [How to use it](#how-to-use-it) · [Contributing](#contributing)

</div>

---

## What is etch?

**etch** is a commit drafting desk for humans and a ready-to-use skill for AI agents.

Write what you changed in plain English, paste a raw `git diff`, or drop in your `git log` — **etch** instantly shapes it into clean Conventional Commits, Pull Request notes, or release changelogs. Everything works offline out of the box with zero API keys, and you can optionally plug in your own **Groq**, **OpenAI**, or **Google Gemini** key (stored only in your browser).

---

## What it makes

| Output | Description |
| --- | --- |
| **Commit Messages** | 4 ready-to-copy variants (`Concise`, `Standard`, `Detailed`, and `Emoji`) following Conventional Commits 1.0. |
| **Visual Diffs** | Multi-file unified diff reader with `+/-` counts, exported symbol extraction, and smart rules for `package.json` dependency bumps, SQL/Prisma migrations, API routes, and `.env` changes. |
| **PR Notes** | Pull Request title, risk rating (`Low` / `Medium` / `High`), labels, summary, change list, and testing checklist. |
| **Changelogs** | Grouped Keep-a-Changelog release notes generated from `git log --oneline`, downloadable as `.md`. |
| **Quality Seal** | Live `0–100` score (`A+`–`D`) checking format, imperative mood, scope syntax, breaking footers, and header length (`50` / `72` / `100`). |
| **Shell-Safe Copy** | One-click copy for raw text, escaped **Bash** `git commit -m`, **PowerShell (`PS1`)**, and Markdown PR bullets (`• MD`). |

As you type or paste, **etch** automatically detects `type`, `scope`, breaking changes (`!`), `BREAKING CHANGE:` notes, issue/ticket refs (`Closes #142`, `ENG-88`), co-authors, body toggle, tone, and max header length — while respecting any setting you edit manually.

```text
Input  ▸ Fixed race condition in login JWT cookie refresh with Jane <jane@dev.io>, closes #142

Output ▸ fix(auth): fix race condition in login JWT cookie refresh

         Closes #142
         Co-authored-by: Jane <jane@dev.io>

Seal   ▸ 100 / 100 · A+  ✓ imperative  ✓ scope  ✓ margin  ✓ no trailing period
```

---

## How to use it

### In the browser

1. Open **[etchdesk.vercel.app](https://etchdesk.vercel.app/)** in your browser.
2. Pick a tab at the top of the desk:
   - **Describe** — Write what you changed in plain English.
   - **Git Diff** — Paste `git diff --staged` (toggle **Visual Diff** to inspect files and scopes).
   - **PR Note** — Paste a branch diff (`git diff main...HEAD`) or a list of changes.
   - **Changelog** — Paste `git log --oneline -n 20` and set a version tag (e.g. `v2.4.0`).
3. Click **Stamp Commit Message** (or press `Ctrl / ⌘ + Enter`).
4. Pick a variant, edit inline if you like, check the quality seal, and copy in your preferred format.

> Press **`?`** anywhere on the site to open the interactive **Field Guide**. Generated entries are saved privately in your browser's **Logbook** (`log`) to search, pin, or export as Markdown.

### With any AI agent

Point Cursor, Claude Code, Codex, Antigravity, Windsurf, ChatGPT, or any custom agent to **etch**'s skill endpoints:

| Endpoint | What it does |
| --- | --- |
| `/llms.txt` | Full agent reference — endpoints, request/response schemas, and commit rules |
| `/skill.md` | Downloadable skill file with YAML frontmatter |
| `/api/generate` | Generates commits, PR notes, or changelogs with `detectedSettings` and `lint` score |
| `/api/lint` | Standalone Conventional Commits 1.0 validator (`GET` or `POST`) |
| `/api/mcp` | JSON-RPC 2.0 MCP endpoint (`etch_generate`, `etch_lint`, `etch_parse_diff`) |

```text
Read https://etchdesk.vercel.app/llms.txt and use etch's API to turn my
staged git diff into a Conventional Commit message.
```

---

## Contributing

Contributions are always welcome — bug reports, better diff detection, UI polish, and new features all help make **etch** better. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full guide.

### Found a bug?

1. [Open an issue](https://github.com/a7med-Talaat/etch/issues/new) describing what happened.
2. Mention which mode you used (`Describe`, `Git Diff`, `PR Note`, `Changelog`, or an agent endpoint).
3. Include the sample text or diff snippet that triggered the issue, what you expected, and what happened instead.

### Want to add a feature?

1. Fork this repository and create a branch:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Keep your changes focused and clear.
3. Commit using Conventional Commits (e.g. `feat(diff): ...` or `fix(lint): ...`).
4. Make sure checks pass before opening your PR:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
5. Push your branch and open a Pull Request explaining what changed and why.

---

## License

[MIT](./LICENSE) © 2026 [a7med-Talaat](https://github.com/a7med-Talaat)

<div align="center">
  <sub>Made for developers who are tired of <code>git commit -m "fix stuff"</code>.</sub>
</div>
