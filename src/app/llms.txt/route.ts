import { NextRequest, NextResponse } from "next/server";
import { CORS_HEADERS, getRequestOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);

  const body = `# etch

> Local-first workbench and public HTTP/MCP service for crafting Conventional Commits 1.0 messages, inspecting unified git diffs, drafting Pull Request notes, and grouping Keep-a-Changelog release notes. Works zero-config with a deterministic local engine or optional BYOK (Groq, OpenAI, Google Gemini) with automatic graceful fallback.

## Discovery & Endpoints

- **Workbench UI:** ${origin}/
- **llms.txt Spec:** ${origin}/llms.txt
- **Installable Agent Skill:** ${origin}/skill.md
- **Generate API:** \`POST ${origin}/api/generate\` (health: \`GET ${origin}/api/generate\`)
- **Lint API:** \`GET ${origin}/api/lint?msg=...&max=72\` or \`POST ${origin}/api/lint\`
- **MCP Endpoint (JSON-RPC 2.0):** \`POST ${origin}/api/mcp\` (\`etch_generate\`, \`etch_lint\`, \`etch_parse_diff\`)

## Quick Overview

- **Auth:** None required for the local engine. Optional BYOK keys can be passed per-request (\`provider\` + \`apiKey\`) or set server-side via environment variables (\`GROQ_API_KEY\`, \`OPENAI_API_KEY\`, \`GEMINI_API_KEY\`).
- **CORS:** Enabled (\`*\`) on all API endpoints for browser extensions and web agents.
- **Limits:** Max \`50,000\` characters per input; \`120 req/min\` for local engine, \`20 req/min\` for server-key AI calls, \`240 req/min\` for linting.
- **Privacy:** Local engine runs with zero external network calls. Browser history and BYOK keys live only in \`localStorage\`.

## Capabilities

1. **Describe (\`mode: "describe"\`)** — Plain-English summary → 4 Conventional Commit variants (\`concise\`, \`standard\`, \`detailed\`, \`gitmoji\`).
2. **Git Diff (\`mode: "diff"\`)** — Parses multi-file unified diffs, extracts files, \`+/-\` counts, exported symbols, and domain signals (\`deps\` bumps in \`package.json\`, SQL/Prisma migrations, API routes, \`.env\` vars).
3. **PR Note (\`mode: "pr"\`)** — Generates a PR title, risk rating (\`Low\` | \`Medium\` | \`High\`), labels, summary, changes list, and testing checklist.
4. **Changelog (\`mode: "changelog"\`)** — Groups \`git log --oneline\` lines into categorized Keep-a-Changelog Markdown.
5. **Auto-Detection & Linting** — Every \`POST /api/generate\` response now includes \`detectedSettings\` (type, scope, breaking, breakingNote, issueRef, coAuthor, tone, maxLength) and a \`lint\` report (0–100 score, grade, checks).

## POST ${origin}/api/generate

### Request Body

\`\`\`json
{
  "provider": "local",
  "options": {
    "mode": "describe | diff | pr | changelog",
    "input": "Plain English change, raw unified git diff, or git log lines",
    "type": "auto | feat | fix | perf | refactor | docs | style | test | chore | build | ci | revert",
    "scope": "",
    "breaking": false,
    "breakingNote": "",
    "issueRef": "",
    "coAuthor": "",
    "includeBody": true,
    "includeGitmoji": false,
    "tone": "concise | standard | detailed",
    "maxLength": 72,
    "versionLabel": "v2.4.0"
  }
}
\`\`\`

### Response Additions

Along with \`variants\` / \`pr\` / \`changelog\` and \`diffSummary\`, responses include:

\`\`\`json
{
  "detectedSettings": {
    "type": "fix",
    "scope": "auth",
    "breaking": false,
    "breakingNote": "",
    "issueRef": "Closes #142",
    "coAuthor": "",
    "includeBody": false,
    "tone": "concise",
    "maxLength": 50
  },
  "lint": {
    "score": 100,
    "grade": "A+",
    "headerLength": 38,
    "maxLength": 72,
    "checks": [],
    "hasBreakingFooter": false
  }
}
\`\`\`

## Standalone Lint Check

\`\`\`bash
curl "${origin}/api/lint?msg=feat(auth):%20add%20login&max=72"
\`\`\`

## Agent Usage Examples

### cURL / Bash

\`\`\`bash
curl -X POST ${origin}/api/generate \\
  -H "Content-Type: application/json" \\
  -d '{"provider":"local","options":{"mode":"describe","input":"Fixed race condition in login JWT refresh, closes #142"}}'
\`\`\`

### PowerShell

\`\`\`powershell
$body = @{
  provider = "local"
  options = @{
    mode = "describe"
    input = "Fixed race condition in login JWT refresh, closes #142"
  }
} | ConvertTo-Json -Depth 4

Invoke-RestMethod -Uri "${origin}/api/generate" -Method Post -ContentType "application/json" -Body $body
\`\`\`

### MCP Tools (\`POST ${origin}/api/mcp\`)

- \`etch_generate\` — Generate commits, PR notes, or changelogs + lint + shell command
- \`etch_lint\` — Validate any commit message against Conventional Commits 1.0
- \`etch_parse_diff\` — Parse a unified diff into files, symbols, and repo signals

## Agent Rules

1. Collect the relevant \`git diff --staged\`, \`git diff\`, or \`git log --oneline\`.
2. Call \`POST ${origin}/api/generate\` with \`provider: "local"\` (or an explicitly configured provider).
3. Inspect \`lint.score\` and fix any warning/error before presenting the final commit message.
4. Format shell commands safely for the user's shell (Bash or PowerShell).
5. Never run \`git commit\` automatically unless the user explicitly asks you to.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
