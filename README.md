<div align="center">

<img src="./src/app/icon.svg" width="64" height="64" alt="etch logo" />

# etch

**Turn messy diffs into commits worth reading.**

[![License: MIT](https://img.shields.io/badge/license-MIT-f06b43.svg)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-5db896.svg)](./CONTRIBUTING.md)

**Live site:** <!-- PASTE YOUR VERCEL LINK HERE -->

</div>

---

## What is `etch`?

**etch** is a free, local-first commit workbench and AI agent skill. It works right away with zero signup and zero API keys required (with optional BYOK support for Groq, OpenAI, or Google Gemini if you want to plug in your own key).

Use it in the browser as a drafting desk, or connect any AI coding agent to it so your agents write clean commits automatically.

---

## What it makes

- **Conventional Commit messages** (4 variants: `Concise`, `Standard`, `Detailed`, and `Emoji`)
- **Visual diff breakdowns** with added/removed line counts, detected file scopes, exported symbols, and smart detection for `package.json` dependency bumps, SQL/Prisma migrations, API routes, and `.env` changes
- **Pull Request notes** with a PR title, risk level (`Low` / `Medium` / `High`), labels, summary, changes list, and testing checklist
- **Release changelogs** grouped from `git log --oneline` into Keep-a-Changelog Markdown (downloadable as `.md`)
- **Quality Seal (`0–100` / `A+`–`D`)** validating Conventional Commits 1.0 rules live as you edit
- **Shell-safe copy outputs** for raw text, escaped **Bash** `git commit -m`, **PowerShell (`PS1`)**, and Markdown PR bullets

Every input also **auto-detects** `type`, `scope`, breaking changes (`!`), `BREAKING CHANGE:` notes, issue/ticket refs (`Closes #142`, `ENG-88`), co-authors, body toggle, tone, and max header length (`50` / `72` / `100`) — without overwriting anything you edit manually.

```text
Input  ▸ Fixed race condition in login JWT cookie refresh with Jane <jane@dev.io>, closes #142

Output ▸ fix(auth): fix race condition in login JWT cookie refresh

         Closes #142
         Co-authored-by: Jane <jane@dev.io>

Seal   ▸ 100 / 100 · A+
```

---

## How to use it

### In the browser

1. Open **etch** in your browser.
2. Pick a folder tab at the top of the desk:
   - **Describe** — Write what you changed in plain English.
   - **Git Diff** — Paste `git diff --staged` (and toggle **Visual Diff** to inspect files and scopes).
   - **PR Note** — Paste a branch diff (`git diff main...HEAD`) or bullet list of changes.
   - **Changelog** — Paste `git log --oneline -n 20` and set a version tag (e.g. `v2.4.0`).
3. Click **Stamp Commit Message** (or press `Ctrl / ⌘ + Enter`).
4. Pick a variant, edit inline if needed, check the quality seal, and copy in your preferred format.

Press **`?`** anywhere on the site to open the interactive **Field Guide** with step-by-step instructions for every mode. All generated entries are saved privately in your browser's **Logbook** (`log`) so you can search, pin, or export them as Markdown.

### With any AI agent

Point Cursor, Claude Code, Codex, Antigravity, Windsurf, ChatGPT, or any custom agent to the live site's skill files:

- **`/llms.txt`** — Universal reference with endpoints, schemas, and commit rules
- **`/skill.md`** — Downloadable skill file ready to drop into an agent's skills folder
- **`/api/generate`** — `POST` endpoint returning commit variants, PR notes, or changelogs + `detectedSettings` + `lint` report
- **`/api/lint`** — Standalone Conventional Commits validator (`GET` or `POST`)
- **`/api/mcp`** — JSON-RPC 2.0 MCP endpoint (`etch_generate`, `etch_lint`, `etch_parse_diff`)

Example prompt:

```text
Read <live-site-url>/llms.txt and use etch's API to turn my
staged git diff into a Conventional Commit message.
```

---

## Contributing

Contributions are welcome — whether it's a bug report, a diff-detection improvement, or a new feature! See [CONTRIBUTING.md](./CONTRIBUTING.md) for details.

### Found a bug?

1. [Open an issue](https://github.com/a7med-Talaat/etch/issues/new) on GitHub.
2. Include what mode you were using (`Describe`, `Git Diff`, `PR Note`, `Changelog`, or an agent endpoint).
3. Share the sample text or diff snippet that triggered it, what you expected, and what happened instead.

### Want to add a feature?

1. Fork this repository and create a new branch (`git checkout -b feat/your-feature`).
2. Make your changes and keep them focused.
3. Commit using Conventional Commits (for example `feat(diff): ...` or `fix(lint): ...`).
4. Verify TypeScript and the build pass cleanly:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
5. Push your branch and open a Pull Request describing what you added and why.

---

## License

[MIT](./LICENSE) © 2026 [a7med-Talaat](https://github.com/a7med-Talaat)
