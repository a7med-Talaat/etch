import { NextRequest, NextResponse } from "next/server";
import { detectSettingsFromInput, generateLocally } from "@/lib/commit-engine";
import { lintCommitMessage } from "@/lib/commit-linter";
import { checkRateLimit, CORS_HEADERS, getClientIp } from "@/lib/http";
import { AI_PROVIDER_MODELS, COMMIT_TYPES } from "@/lib/presets";
import type {
  AiProvider,
  CommitType,
  GenerateOptions,
  GenerateResult,
  InputMode,
  SelectableCommitType,
  ToneOption,
} from "@/lib/types";

interface RequestBody {
  options?: Partial<GenerateOptions>;
  provider?: AiProvider;
  apiKey?: string;
  model?: string;
}

const MAX_INPUT_CHARS = 50_000;
const VALID_MODES = new Set<InputMode>(["describe", "diff", "pr", "changelog"]);
const VALID_TYPES = new Set<string>(["auto", ...COMMIT_TYPES.map((t) => t.type)]);
const VALID_TONES = new Set<ToneOption>(["concise", "standard", "detailed"]);
const VALID_PROVIDERS = new Set<AiProvider>(["local", "groq", "openai", "gemini"]);
const VALID_LENGTHS = new Set([50, 72, 100]);

function buildSystemPrompt(opts: GenerateOptions): string {
  if (opts.mode === "pr") {
    return [
      "You are etch, an expert software engineer writing crisp Pull Request titles and Markdown descriptions.",
      "Respond ONLY with valid JSON matching this schema:",
      '{"title":"type(scope): imperative title","markdown":"## Summary\\n...\\n## Changes\\n- ...\\n## Testing\\n- [ ] ...","labels":["feat"],"risk":"Low|Medium|High"}',
      "Keep titles under 72 chars in imperative mood. No markdown fences around JSON.",
    ].join("\n");
  }

  if (opts.mode === "changelog") {
    return [
      "You are etch, an expert release engineer generating Keep-a-Changelog release notes.",
      "Respond ONLY with valid JSON matching this schema:",
      '{"version":"vNext","markdown":"## vNext\\n...","groups":[{"key":"feat","title":"Features","emoji":"✨","items":[{"hash":"","scope":"","subject":"","breaking":false,"raw":""}]}],"totalCommits":1,"breakingCount":0}',
      "Group commits cleanly. No markdown fences around JSON.",
    ].join("\n");
  }

  return [
    "You are etch, an expert developer tool that writes flawless Conventional Commits 1.0 messages.",
    "Rules:",
    "- Use lowercase type and optional lowercase scope.",
    "- Use imperative mood ('add', 'fix', 'refactor', never 'added' or 'fixed').",
    "- No trailing period on subject lines.",
    `- Keep header lines <= ${opts.maxLength} characters.`,
    opts.breaking ? "- Include `!` after type/scope and a `BREAKING CHANGE:` footer." : "",
    opts.issueRef.trim() ? `- Include footer reference: ${opts.issueRef.trim()}` : "",
    opts.coAuthor.trim() ? `- Include footer: Co-authored-by: ${opts.coAuthor.trim()}` : "",
    "Respond ONLY with valid JSON matching this schema (no markdown fences):",
    '{"concise":"...","standard":"...","detailed":"header\\n\\n- bullet 1\\n- bullet 2","gitmoji":"✨ ..."}',
  ]
    .filter(Boolean)
    .join("\n");
}

function buildUserPrompt(opts: GenerateOptions): string {
  return [
    `Mode: ${opts.mode}`,
    `Requested type: ${opts.type}`,
    opts.scope.trim() ? `Requested scope: ${opts.scope.trim()}` : "Scope: infer if appropriate",
    `Tone: ${opts.tone}`,
    `Include body: ${opts.includeBody}`,
    opts.breaking ? `Breaking change note: ${opts.breakingNote || "Yes"}` : "",
    opts.versionLabel ? `Version: ${opts.versionLabel}` : "",
    "",
    "Input:",
    opts.input.slice(0, 14000),
  ]
    .filter(Boolean)
    .join("\n");
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callExternalAi(
  provider: "groq" | "openai" | "gemini",
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  if (provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Gemini returned HTTP ${res.status}`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  }

  const endpoint =
    provider === "groq"
      ? "https://api.groq.com/openai/v1/chat/completions"
      : "https://api.openai.com/openai/v1/chat/completions";

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`${provider === "groq" ? "Groq" : "OpenAI"} returned HTTP ${res.status}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

function resolveProviderConfig(body: RequestBody): {
  provider: "groq" | "openai" | "gemini";
  apiKey: string;
  model: string;
  usesServerKey: boolean;
} | null {
  const reqProvider = body.provider;
  const reqKey = body.apiKey?.trim();

  if (reqProvider && reqProvider !== "local" && reqKey) {
    const meta = AI_PROVIDER_MODELS[reqProvider];
    return {
      provider: reqProvider,
      apiKey: reqKey,
      model: body.model?.trim() || meta.defaultModel,
      usesServerKey: false,
    };
  }

  if (process.env.GROQ_API_KEY) {
    return {
      provider: "groq",
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || AI_PROVIDER_MODELS.groq.defaultModel,
      usesServerKey: true,
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || AI_PROVIDER_MODELS.openai.defaultModel,
      usesServerKey: true,
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: "gemini",
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || AI_PROVIDER_MODELS.gemini.defaultModel,
      usesServerKey: true,
    };
  }
  return null;
}

function enrichResponse(result: GenerateResult, opts: GenerateOptions) {
  const detectedSettings =
    opts.mode === "changelog" ? null : detectSettingsFromInput(opts.input);
  const lintTarget =
    result.mode === "pr"
      ? result.pr?.title
      : result.mode === "changelog"
      ? null
      : result.variants?.standard;
  const lint = lintTarget ? lintCommitMessage(lintTarget, opts.maxLength) : null;

  return {
    ...result,
    detectedSettings,
    lint,
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rawLength = Number(req.headers.get("content-length") || "0");
  if (rawLength > MAX_INPUT_CHARS * 2) {
    return NextResponse.json(
      { error: `Payload too large. Max input size is ${MAX_INPUT_CHARS} characters.` },
      { status: 413, headers: CORS_HEADERS }
    );
  }

  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const rawOpts = body?.options;
  if (!rawOpts || typeof rawOpts.input !== "string" || !rawOpts.input.trim()) {
    return NextResponse.json(
      { error: "Missing `options.input`. Provide a description, unified git diff, or git log lines." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (rawOpts.input.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { error: `Input exceeds maximum length of ${MAX_INPUT_CHARS} characters.` },
      { status: 413, headers: CORS_HEADERS }
    );
  }

  const provider: AiProvider = body.provider ?? "local";
  if (!VALID_PROVIDERS.has(provider)) {
    return NextResponse.json(
      { error: `Unsupported provider "${String(body.provider)}". Use local, groq, openai, or gemini.` },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const mode: InputMode = rawOpts.mode ?? "describe";
  if (!VALID_MODES.has(mode)) {
    return NextResponse.json(
      { error: `Invalid mode "${String(rawOpts.mode)}". Use describe, diff, pr, or changelog.` },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const rawType = rawOpts.type ?? "auto";
  if (!VALID_TYPES.has(rawType)) {
    return NextResponse.json(
      { error: `Invalid type "${String(rawOpts.type)}".` },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const tone: ToneOption = rawOpts.tone ?? "standard";
  if (!VALID_TONES.has(tone)) {
    return NextResponse.json(
      { error: `Invalid tone "${String(rawOpts.tone)}". Use concise, standard, or detailed.` },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const maxLength = (VALID_LENGTHS.has(rawOpts.maxLength ?? 72)
    ? (rawOpts.maxLength ?? 72)
    : 72) as 50 | 72 | 100;

  const detected = mode === "changelog" ? null : detectSettingsFromInput(rawOpts.input);

  const options: GenerateOptions = {
    mode,
    input: rawOpts.input.trim(),
    type: (rawType as SelectableCommitType) || "auto",
    scope: typeof rawOpts.scope === "string" ? rawOpts.scope.slice(0, 40) : "",
    breaking: typeof rawOpts.breaking === "boolean" ? rawOpts.breaking : Boolean(detected?.breaking),
    breakingNote:
      typeof rawOpts.breakingNote === "string" && rawOpts.breakingNote.trim()
        ? rawOpts.breakingNote.slice(0, 300)
        : detected?.breakingNote ?? "",
    issueRef:
      typeof rawOpts.issueRef === "string" && rawOpts.issueRef.trim()
        ? rawOpts.issueRef.slice(0, 80)
        : detected?.issueRef ?? "",
    coAuthor:
      typeof rawOpts.coAuthor === "string" && rawOpts.coAuthor.trim()
        ? rawOpts.coAuthor.slice(0, 120)
        : detected?.coAuthor ?? "",
    includeBody: typeof rawOpts.includeBody === "boolean" ? rawOpts.includeBody : true,
    includeGitmoji: Boolean(rawOpts.includeGitmoji),
    tone,
    maxLength,
    versionLabel:
      typeof rawOpts.versionLabel === "string" && rawOpts.versionLabel.trim()
        ? rawOpts.versionLabel.slice(0, 40)
        : "vNext",
  };

  // Rate limiting: generous for local deterministic engine, tighter for external AI
  const config = provider === "local" ? null : resolveProviderConfig({ ...body, provider });
  const rate = checkRateLimit(
    `${config?.usesServerKey ? "ai" : "gen"}:${ip}`,
    config?.usesServerKey ? 20 : 120,
    60_000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          ...CORS_HEADERS,
          "Retry-After": String(rate.retryAfterSec),
        },
      }
    );
  }

  const baseline = generateLocally(options);

  if (!config) {
    return NextResponse.json(enrichResponse(baseline, options), { headers: CORS_HEADERS });
  }

  try {
    const rawText = await callExternalAi(
      config.provider,
      config.apiKey,
      config.model,
      buildSystemPrompt(options),
      buildUserPrompt(options)
    );
    const parsed = extractJsonObject(rawText);
    if (!parsed) throw new Error("Could not parse structured output from model");

    const aiResult: GenerateResult = {
      ...baseline,
      engine: config.provider,
      modelUsed: config.model,
      inferredType: (baseline.inferredType || "feat") as CommitType,
      generatedAt: Date.now(),
    };

    if (options.mode === "pr" && typeof parsed.title === "string" && typeof parsed.markdown === "string") {
      aiResult.pr = {
        title: parsed.title,
        markdown: parsed.markdown,
        labels: Array.isArray(parsed.labels)
          ? parsed.labels.filter((l): l is string => typeof l === "string")
          : baseline.pr?.labels ?? [],
        risk:
          parsed.risk === "High" || parsed.risk === "Medium" || parsed.risk === "Low"
            ? parsed.risk
            : baseline.pr?.risk ?? "Low",
      };
    } else if (options.mode === "changelog" && typeof parsed.markdown === "string") {
      aiResult.changelog = {
        version: typeof parsed.version === "string" ? parsed.version : baseline.changelog?.version ?? "vNext",
        markdown: parsed.markdown,
        groups: Array.isArray(parsed.groups)
          ? (parsed.groups as NonNullable<GenerateResult["changelog"]>["groups"])
          : baseline.changelog?.groups ?? [],
        totalCommits:
          typeof parsed.totalCommits === "number"
            ? parsed.totalCommits
            : baseline.changelog?.totalCommits ?? 0,
        breakingCount:
          typeof parsed.breakingCount === "number"
            ? parsed.breakingCount
            : baseline.changelog?.breakingCount ?? 0,
      };
    } else if (
      typeof parsed.concise === "string" &&
      typeof parsed.standard === "string" &&
      typeof parsed.detailed === "string"
    ) {
      aiResult.variants = {
        concise: parsed.concise,
        standard: parsed.standard,
        detailed: parsed.detailed,
        gitmoji:
          typeof parsed.gitmoji === "string"
            ? parsed.gitmoji
            : baseline.variants?.gitmoji ?? parsed.standard,
      };
    } else {
      throw new Error("Model response missed expected fields");
    }

    return NextResponse.json(enrichResponse(aiResult, options), { headers: CORS_HEADERS });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Provider unavailable";
    return NextResponse.json(
      enrichResponse(
        {
          ...baseline,
          fallbackReason: `${detail} — used the local etch engine instead.`,
        },
        options
      ),
      { headers: CORS_HEADERS }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      localEngine: true,
      limits: {
        maxInputChars: MAX_INPUT_CHARS,
        localRequestsPerMin: 120,
        serverAiRequestsPerMin: 20,
      },
      endpoints: {
        generate: "POST /api/generate",
        lint: "GET /api/lint?msg=...&max=72",
        mcp: "POST /api/mcp",
        llmsTxt: "GET /llms.txt",
        skillMd: "GET /skill.md",
      },
      serverProviders: {
        groq: Boolean(process.env.GROQ_API_KEY),
        openai: Boolean(process.env.OPENAI_API_KEY),
        gemini: Boolean(process.env.GEMINI_API_KEY),
      },
    },
    { headers: CORS_HEADERS }
  );
}
