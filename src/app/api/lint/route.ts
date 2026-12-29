import { NextRequest, NextResponse } from "next/server";
import { lintCommitMessage } from "@/lib/commit-linter";
import { checkRateLimit, CORS_HEADERS, getClientIp } from "@/lib/http";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

function parseMax(raw: string | number | null | undefined): number {
  const n = typeof raw === "number" ? raw : Number(raw || 72);
  if (!Number.isFinite(n) || n < 20 || n > 200) return 72;
  return Math.round(n);
}

export async function GET(req: NextRequest) {
  const rate = checkRateLimit(`lint:${getClientIp(req)}`, 240, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { ...CORS_HEADERS, "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const msg = req.nextUrl.searchParams.get("msg") ?? req.nextUrl.searchParams.get("message") ?? "";
  if (!msg.trim()) {
    return NextResponse.json(
      {
        error: "Missing `msg` query parameter.",
        usage: "GET /api/lint?msg=feat(auth):%20add%20login&max=72",
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const maxLength = parseMax(req.nextUrl.searchParams.get("max"));
  const report = lintCommitMessage(msg.slice(0, 10_000), maxLength);
  const valid = report.checks.every((c) => c.severity !== "error");

  return NextResponse.json({ ok: true, valid, ...report }, { headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const rate = checkRateLimit(`lint:${getClientIp(req)}`, 240, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { ...CORS_HEADERS, "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: { message?: string; msg?: string; maxLength?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const msg = body.message ?? body.msg ?? "";
  if (!msg.trim()) {
    return NextResponse.json(
      { error: "Missing `message` field." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const maxLength = parseMax(body.maxLength);
  const report = lintCommitMessage(msg.slice(0, 10_000), maxLength);
  const valid = report.checks.every((c) => c.severity !== "error");

  return NextResponse.json({ ok: true, valid, ...report }, { headers: CORS_HEADERS });
}
