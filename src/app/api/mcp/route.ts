import { NextRequest, NextResponse } from "next/server";
import { detectSettingsFromInput, generateLocally } from "@/lib/commit-engine";
import { lintCommitMessage } from "@/lib/commit-linter";
import { parseGitDiff } from "@/lib/diff-parser";
import { formatGitCommand } from "@/lib/formatters";
import { checkRateLimit, CORS_HEADERS, getClientIp } from "@/lib/http";
import type { GenerateOptions, InputMode, SelectableCommitType, ToneOption } from "@/lib/types";

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const TOOLS = [
  {
    name: "etch_generate",
    description:
      "Generate Conventional Commits (4 variants), a PR description, or a grouped Keep-a-Changelog from plain English, unified git diff, or git log output. Includes auto-detected settings and a 0–100 lint report.",
    inputSchema: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          enum: ["describe", "diff", "pr", "changelog"],
          default: "describe",
        },
        input: {
          type: "string",
          description: "Plain English change, raw unified git diff, or git log --oneline lines",
        },
        type: { type: "string", default: "auto" },
        scope: { type: "string", default: "" },
        breaking: { type: "boolean", default: false },
        issueRef: { type: "string", default: "" },
        coAuthor: { type: "string", default: "" },
        tone: { type: "string", enum: ["concise", "standard", "detailed"], default: "standard" },
        maxLength: { type: "number", enum: [50, 72, 100], default: 72 },
        versionLabel: { type: "string", default: "vNext" },
        shell: { type: "string", enum: ["bash", "powershell"], default: "bash" },
      },
      required: ["input"],
    },
  },
  {
    name: "etch_lint",
    description: "Score and validate a commit message against Conventional Commits 1.0.",
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string", description: "Commit message to lint" },
        maxLength: { type: "number", default: 72 },
      },
      required: ["message"],
    },
  },
  {
    name: "etch_parse_diff",
    description:
      "Parse a unified git diff and return changed files, +/- counts, symbols, suggested type/scopes, and domain signals (deps, db-migration, api-route, env-config).",
    inputSchema: {
      type: "object",
      properties: {
        diff: { type: "string", description: "Raw unified git diff output" },
      },
      required: ["diff"],
    },
  },
];

function rpcOk(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, result },
    { headers: CORS_HEADERS }
  );
}

function rpcErr(id: string | number | null | undefined, code: number, message: string) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { headers: CORS_HEADERS }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      name: "etch-mcp",
      version: "1.0.0",
      protocol: "JSON-RPC 2.0 (POST /api/mcp)",
      tools: TOOLS.map((t) => t.name),
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  const rate = checkRateLimit(`mcp:${getClientIp(req)}`, 120, 60_000);
  if (!rate.allowed) {
    return rpcErr(null, -32000, "Rate limit exceeded");
  }

  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return rpcErr(null, -32700, "Parse error");
  }

  const { id, method, params } = body;

  if (method === "initialize") {
    return rpcOk(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "etch", version: "1.0.0" },
    });
  }

  if (method === "notifications/initialized") {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
  }

  if (method === "tools/list") {
    return rpcOk(id, { tools: TOOLS });
  }

  if (method === "tools/call") {
    const name = typeof params?.name === "string" ? params.name : "";
    const args = (params?.arguments ?? {}) as Record<string, unknown>;

    if (name === "etch_lint") {
      const msg = typeof args.message === "string" ? args.message : "";
      const maxLength = typeof args.maxLength === "number" ? args.maxLength : 72;
      const report = lintCommitMessage(msg, maxLength);
      return rpcOk(id, {
        content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
      });
    }

    if (name === "etch_parse_diff") {
      const diff = typeof args.diff === "string" ? args.diff : "";
      const summary = parseGitDiff(diff);
      return rpcOk(id, {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
      });
    }

    if (name === "etch_generate") {
      const input = typeof args.input === "string" ? args.input.slice(0, 50_000) : "";
      if (!input.trim()) {
        return rpcErr(id, -32602, "Missing required argument `input`");
      }
      const mode = (["describe", "diff", "pr", "changelog"].includes(String(args.mode))
        ? String(args.mode)
        : "describe") as InputMode;
      const detected = mode === "changelog" ? null : detectSettingsFromInput(input);
      const maxLength = ([50, 72, 100].includes(Number(args.maxLength))
        ? Number(args.maxLength)
        : 72) as 50 | 72 | 100;

      const options: GenerateOptions = {
        mode,
        input,
        type: (typeof args.type === "string" ? args.type : "auto") as SelectableCommitType,
        scope: typeof args.scope === "string" ? args.scope : "",
        breaking: typeof args.breaking === "boolean" ? args.breaking : Boolean(detected?.breaking),
        breakingNote: detected?.breakingNote ?? "",
        issueRef: typeof args.issueRef === "string" && args.issueRef ? args.issueRef : detected?.issueRef ?? "",
        coAuthor: typeof args.coAuthor === "string" && args.coAuthor ? args.coAuthor : detected?.coAuthor ?? "",
        includeBody: true,
        includeGitmoji: false,
        tone: (["concise", "standard", "detailed"].includes(String(args.tone))
          ? String(args.tone)
          : "standard") as ToneOption,
        maxLength,
        versionLabel: typeof args.versionLabel === "string" ? args.versionLabel : "vNext",
      };

      const result = generateLocally(options);
      const shell = args.shell === "powershell" ? "powershell" : "bash";
      const standard = result.variants?.standard;
      const payload = {
        ...result,
        detectedSettings: detected,
        lint: standard ? lintCommitMessage(standard, maxLength) : null,
        shellCommand: standard ? formatGitCommand(standard, shell) : null,
      };
      return rpcOk(id, {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      });
    }

    return rpcErr(id, -32601, `Unknown tool: ${name}`);
  }

  return rpcErr(id, -32601, `Method not found: ${String(method)}`);
}
