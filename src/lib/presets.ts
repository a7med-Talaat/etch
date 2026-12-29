import type { CommitType, CommitTypeMeta, InputMode } from "./types";

export const COMMIT_TYPES: CommitTypeMeta[] = [
  {
    type: "feat",
    label: "feat",
    emoji: "✨",
    description: "A new feature or capability",
    color: "#e04e2a",
    badgeClass: "bg-[#e04e2a]/12 text-[#e86b4a] border-[#e04e2a]/30",
  },
  {
    type: "fix",
    label: "fix",
    emoji: "🐛",
    description: "A bug fix or error resolution",
    color: "#cf5656",
    badgeClass: "bg-[#cf5656]/12 text-[#e07979] border-[#cf5656]/30",
  },
  {
    type: "perf",
    label: "perf",
    emoji: "⚡",
    description: "A performance improvement",
    color: "#c99236",
    badgeClass: "bg-[#c99236]/12 text-[#dfb15d] border-[#c99236]/30",
  },
  {
    type: "refactor",
    label: "refactor",
    emoji: "♻️",
    description: "Code restructuring without behavior change",
    color: "#5f8fb3",
    badgeClass: "bg-[#5f8fb3]/12 text-[#85b0d1] border-[#5f8fb3]/30",
  },
  {
    type: "docs",
    label: "docs",
    emoji: "📝",
    description: "Documentation or README updates",
    color: "#7d8f9e",
    badgeClass: "bg-[#7d8f9e]/12 text-[#a7b6c4] border-[#7d8f9e]/30",
  },
  {
    type: "style",
    label: "style",
    emoji: "💄",
    description: "Formatting, UI styling, or whitespace",
    color: "#a8798f",
    badgeClass: "bg-[#a8798f]/12 text-[#c89fb2] border-[#a8798f]/30",
  },
  {
    type: "test",
    label: "test",
    emoji: "🧪",
    description: "Adding or updating test coverage",
    color: "#5b9a6f",
    badgeClass: "bg-[#5b9a6f]/12 text-[#7ebe91] border-[#5b9a6f]/30",
  },
  {
    type: "chore",
    label: "chore",
    emoji: "🔧",
    description: "Maintenance, tooling, or housekeeping",
    color: "#8f8b81",
    badgeClass: "bg-[#8f8b81]/12 text-[#b1ada3] border-[#8f8b81]/30",
  },
  {
    type: "build",
    label: "build",
    emoji: "📦",
    description: "Build system or dependency updates",
    color: "#b87f4d",
    badgeClass: "bg-[#b87f4d]/12 text-[#d4a173] border-[#b87f4d]/30",
  },
  {
    type: "ci",
    label: "ci",
    emoji: "👷",
    description: "CI/CD workflows and pipeline config",
    color: "#5c9691",
    badgeClass: "bg-[#5c9691]/12 text-[#80b5b0] border-[#5c9691]/30",
  },
  {
    type: "revert",
    label: "revert",
    emoji: "⏪",
    description: "Revert a previous commit",
    color: "#b85c5c",
    badgeClass: "bg-[#b85c5c]/12 text-[#d68181] border-[#b85c5c]/30",
  },
];

export const COMMIT_TYPE_MAP: Record<CommitType, CommitTypeMeta> =
  Object.fromEntries(COMMIT_TYPES.map((t) => [t.type, t])) as Record<
    CommitType,
    CommitTypeMeta
  >;

export const COMMON_SCOPES = [
  "auth",
  "ui",
  "api",
  "db",
  "core",
  "hooks",
  "config",
  "cli",
  "deps",
  "docs",
  "router",
  "state",
];

export interface ExamplePreset {
  id: string;
  label: string;
  mode: InputMode;
  type: "auto" | CommitType;
  scope: string;
  breaking?: boolean;
  breakingNote?: string;
  issueRef?: string;
  input: string;
}

export const EXAMPLE_PRESETS: ExamplePreset[] = [
  {
    id: "jwt-auth",
    label: "JWT Token Rotation",
    mode: "describe",
    type: "feat",
    scope: "auth",
    issueRef: "Closes #142",
    input:
      "Added JWT refresh token rotation with HTTP-only secure cookies and automatic logout when a refresh token expires or fails reuse detection.",
  },
  {
    id: "race-condition",
    label: "Fix Search Race",
    mode: "describe",
    type: "fix",
    scope: "search",
    issueRef: "Fixes #208",
    input:
      "Fixed race condition in live search autocomplete where slow responses from older queries overwrote newer results. Added AbortController cleanup.",
  },
  {
    id: "breaking-api",
    label: "Breaking API v2",
    mode: "describe",
    type: "refactor",
    scope: "api",
    breaking: true,
    breakingNote: "Response payloads now return `{ data, meta }` instead of a raw array.",
    input:
      "Renamed pagination query parameters from offset/limit to cursor/pageSize and wrapped all REST collection endpoints in a consistent envelope.",
  },
  {
    id: "diff-auth",
    label: "Auth Guard Diff",
    mode: "diff",
    type: "auto",
    scope: "",
    input: `diff --git a/src/lib/auth.ts b/src/lib/auth.ts
index 4a1f92c..b83e10d 100644
--- a/src/lib/auth.ts
+++ b/src/lib/auth.ts
@@ -12,10 +12,28 @@ export interface Session {
   userId: string;
+  refreshTokenId: string;
   expiresAt: number;
 }
 
-export function validateToken(token: string) {
-  return token.length > 0;
+export function validateToken(token: string): boolean {
+  if (!token || token.split(".").length !== 3) {
+    return false;
+  }
+  return token.length > 20;
+}
+
+export async function rotateRefreshToken(tokenId: string) {
+  const revoked = await revokeToken(tokenId);
+  if (!revoked) throw new Error("Refresh token already used");
+  return issueNewTokenPair(tokenId);
 }
diff --git a/src/lib/auth.test.ts b/src/lib/auth.test.ts
new file mode 100644
index 0000000..9c21d4a
--- /dev/null
+++ b/src/lib/auth.test.ts
@@ -0,0 +1,14 @@
+import { validateToken } from "./auth";
+
+test("rejects malformed JWT strings", () => {
+  expect(validateToken("")).toBe(false);
+  expect(validateToken("not-a-jwt")).toBe(false);
+});`,
  },
  {
    id: "diff-perf",
    label: "Virtual List Perf",
    mode: "diff",
    type: "auto",
    scope: "",
    input: `diff --git a/src/components/CommitList.tsx b/src/components/CommitList.tsx
index 8e12a0f..1d7b4c2 100644
--- a/src/components/CommitList.tsx
+++ b/src/components/CommitList.tsx
@@ -1,18 +1,24 @@
-import React from "react";
+import React, { useMemo, useCallback } from "react";
 
 export function CommitList({ items, query }: Props) {
-  const filtered = items.filter((item) =>
-    item.message.toLowerCase().includes(query.toLowerCase())
-  );
+  const filtered = useMemo(() => {
+    const normalized = query.trim().toLowerCase();
+    if (!normalized) return items;
+    return items.filter((item) =>
+      item.message.toLowerCase().includes(normalized)
+    );
+  }, [items, query]);
+
+  const renderRow = useCallback((id: string) => (
+    <CommitRow key={id} id={id} />
+  ), []);
 
-  return <div>{filtered.map((item) => <CommitRow key={item.id} id={item.id} />)}</div>;
+  return <div className="contain-content">{filtered.map((item) => renderRow(item.id))}</div>;
 }`,
  },
  {
    id: "pr-oauth",
    label: "OAuth PR Summary",
    mode: "pr",
    type: "auto",
    scope: "auth",
    input: `diff --git a/src/app/api/oauth/callback/route.ts b/src/app/api/oauth/callback/route.ts
new file mode 100644
--- /dev/null
+++ b/src/app/api/oauth/callback/route.ts
@@ -0,0 +1,24 @@
+export async function GET(req: Request) {
+  const code = new URL(req.url).searchParams.get("code");
+  if (!code) return new Response("Missing code", { status: 400 });
+  return exchangeCodeForSession(code);
+}
diff --git a/src/components/SignInButton.tsx b/src/components/SignInButton.tsx
--- a/src/components/SignInButton.tsx
+++ b/src/components/SignInButton.tsx
@@ -4,3 +4,7 @@ export function SignInButton() {
-  return <button>Login</button>;
+  return (
+    <button onClick={startOAuthFlow}>
+      Continue with GitHub
+    </button>
+  );
+}`,
  },
  {
    id: "changelog-v2",
    label: "v2.4.0 Release Notes",
    mode: "changelog",
    type: "auto",
    scope: "",
    input: `a91f3c2 feat(auth): add passkey sign-in with WebAuthn support
b42d18e feat(cli): add interactive diff preview flag --preview
c83e91a fix(api): prevent duplicate webhook retries on 502 responses
d11a74b perf(editor): memoize syntax highlighter tokens for large diffs
e52c09f feat(api)!: switch rate limit headers to RFC 9110 format
f78b21c docs(readme): add Git hook installation instructions
0a9c33d test(auth): cover expired refresh token rotation path
1b2e44f chore(deps): upgrade Next.js and Tailwind CSS packages`,
  },
];

export const AI_PROVIDER_MODELS: Record<
  "groq" | "openai" | "gemini",
  { label: string; defaultModel: string; models: string[]; placeholder: string }
> = {
  groq: {
    label: "Groq",
    defaultModel: "llama-3.1-8b-instant",
    models: [
      "llama-3.1-8b-instant",
      "meta-llama/llama-4-scout-17b-16e-instruct",
      "qwen/qwen3-32b",
    ],
    placeholder: "gsk_...",
  },
  openai: {
    label: "OpenAI",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1-nano"],
    placeholder: "sk-...",
  },
  gemini: {
    label: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    models: ["gemini-2.5-flash", "gemini-2.5-flash-lite"],
    placeholder: "AIza...",
  },
};
