import { NextRequest, NextResponse } from "next/server";
import { CORS_HEADERS, getRequestOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);

  const body = `---
name: etch
description: Generate lint-scored Conventional Commits, Pull Request notes, and Keep-a-Changelog release notes from plain English, unified git diffs, or git logs using the etch API or MCP endpoint.
homepage: ${origin}
---

# etch — Commit, PR & Changelog Skill

Use this skill whenever the user asks for a commit message, PR title/description, release changelog, diff summary, or Conventional Commits lint check.

## Endpoints

- Generate: \`POST ${origin}/api/generate\`
- Lint: \`GET ${origin}/api/lint?msg=<encoded-message>&max=72\` (or \`POST\`)
- MCP (JSON-RPC 2.0): \`POST ${origin}/api/mcp\` (\`etch_generate\`, \`etch_lint\`, \`etch_parse_diff\`)
- Full reference: \`${origin}/llms.txt\`

## Workflow

1. Gather input from the repository:
   - Commit message: \`git diff --staged\` (or \`git diff\`)
   - PR description: \`git diff main...HEAD\`
   - Changelog: \`git log --oneline -n 20\`
2. Send a \`POST\` request to \`${origin}/api/generate\` with \`provider: "local"\` (no API key needed):

\`\`\`json
{
  "provider": "local",
  "options": {
    "mode": "diff",
    "input": "<raw git diff or description>"
  }
}
\`\`\`

3. Check \`response.lint.score\` and \`response.detectedSettings\` (type, scope, breaking, issueRef, coAuthor).
4. Present the recommended commit message (\`variants.standard\`), mention alternatives (\`concise\`, \`detailed\`, \`gitmoji\`) when useful, and provide a properly escaped \`git commit -m\` command for the user's shell.
5. Never execute \`git commit\` unless the user explicitly instructs you to commit.

## Conventional Commits Rules

- Format: \`<type>(<optional-scope>)<!>: <imperative subject>\`
- Types: \`feat\`, \`fix\`, \`perf\`, \`refactor\`, \`docs\`, \`style\`, \`test\`, \`chore\`, \`build\`, \`ci\`, \`revert\`
- Lowercase imperative mood, no trailing period, header <= 72 chars (50 ideal).
- Include \`BREAKING CHANGE:\` footer whenever \`!\` is used.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
