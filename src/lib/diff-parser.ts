import type { CommitType, DiffFile, DiffLine, DiffSummary } from "./types";

const IGNORED_SCOPE_SEGMENTS = new Set([
  "src",
  "app",
  "lib",
  "packages",
  "pkg",
  "internal",
  "pages",
  "index",
  "utils",
  "helpers",
  "common",
  "shared",
  "__tests__",
  "tests",
  "test",
  "spec",
  "dist",
  "build",
]);

function categorizeFile(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (/(^|\/)(test|tests|__tests__|spec|specs)\//.test(lower) || /\.(test|spec)\.[a-z0-9]+$/.test(lower)) {
    return "test";
  }
  if (/\.github\/workflows\/|\.gitlab-ci|jenkinsfile|circleci/i.test(lower)) {
    return "ci";
  }
  if (/(^|\/)(migrations?|prisma|drizzle)\//.test(lower) || /\.(sql|prisma)$/.test(lower)) {
    return "db";
  }
  if (/(^|\/)\.env(\.[a-z0-9_-]+)?$/.test(lower)) {
    return "env";
  }
  if (/(^|\/)(app|src\/app)\/api\/.*route\.[tj]sx?$/.test(lower) || /(^|\/)pages\/api\//.test(lower)) {
    return "api";
  }
  if (/\.(md|mdx|rst|txt)$/.test(lower) || /(^|\/)(docs|documentation)\//.test(lower)) {
    return "docs";
  }
  if (/\.(css|scss|sass|less|styl)$/.test(lower)) {
    return "style";
  }
  if (/(^|\/)(package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|cargo\.toml|go\.mod|pyproject\.toml|tsconfig\.json|next\.config\.|vite\.config\.|webpack\.config\.|dockerfile|postcss\.config\.|eslint\.config\.)/.test(lower)) {
    return "build";
  }
  return "code";
}

function cleanScopeSegment(seg: string): string {
  return seg
    .replace(/\.(test|spec)\.[a-z0-9]+$/i, "")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function extractScopesFromPaths(paths: string[]): string[] {
  const counts = new Map<string, number>();

  for (const raw of paths) {
    const parts = raw.replace(/^\/+/, "").split("/").filter(Boolean);
    const cleaned = parts
      .map(cleanScopeSegment)
      .filter((s) => s.length >= 2 && s.length <= 18 && !IGNORED_SCOPE_SEGMENTS.has(s));

    for (const seg of cleaned.slice(-2)) {
      counts.set(seg, (counts.get(seg) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)
    .map(([scope]) => scope)
    .slice(0, 5);
}

function extractSymbolsFromLine(content: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\b(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    /\b(?:export\s+)?(?:const|let)\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_][A-Za-z0-9_]*)\s*=>/g,
    /\b(?:export\s+)?class\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    /\b(?:export\s+)?(?:interface|type)\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    /\bdef\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/g,
    /\bfunc\s+(?:\([^)]*\)\s*)?([A-Za-z_][A-Za-z0-9_]*)\s*\(/g,
    /\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*[<(]/g,
  ];

  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) {
      const name = m[1];
      if (name && name.length >= 2 && !["GET", "POST", "PUT", "DELETE", "PATCH"].includes(name)) {
        found.push(name);
      }
    }
  }
  return found;
}

export function looksLikeGitDiff(input: string): boolean {
  return (
    /^diff --git /m.test(input) ||
    (/^---\s+\S+/m.test(input) && /^\+\+\+\s+\S+/m.test(input)) ||
    /^@@\s+-\d+(?:,\d+)?\s+\+\d+(?:,\d+)?\s+@@/m.test(input)
  );
}

export function parseGitDiff(rawInput: string): DiffSummary {
  const rawLines = rawInput.replace(/\r\n/g, "\n").split("\n");
  const files: DiffFile[] = [];

  let current: DiffFile | null = null;
  let oldLineNum = 0;
  let newLineNum = 0;
  const globalSymbols = new Set<string>();
  const addedCodeLines: string[] = [];
  const deletedCodeLines: string[] = [];

  const pushCurrent = () => {
    if (current) {
      current.category = categorizeFile(current.path);
      files.push(current);
      current = null;
    }
  };

  for (const line of rawLines) {
    const gitHeader = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
    if (gitHeader) {
      pushCurrent();
      const oldPath = gitHeader[1];
      const newPath = gitHeader[2];
      current = {
        path: newPath,
        oldPath: oldPath !== newPath ? oldPath : undefined,
        status: oldPath !== newPath ? "renamed" : "modified",
        additions: 0,
        deletions: 0,
        lines: [{ kind: "meta", content: line }],
        symbols: [],
        category: "code",
      };
      continue;
    }

    if (!current && /^---\s+/.test(line)) {
      current = {
        path: "patch",
        status: "modified",
        additions: 0,
        deletions: 0,
        lines: [],
        symbols: [],
        category: "code",
      };
    }

    if (!current) {
      // Fallback for snippet-only diffs without diff --git header
      if (line.startsWith("+") && !line.startsWith("+++")) {
        current = {
          path: "changes",
          status: "modified",
          additions: 0,
          deletions: 0,
          lines: [],
          symbols: [],
          category: "code",
        };
      } else if (line.startsWith("-") && !line.startsWith("---")) {
        current = {
          path: "changes",
          status: "modified",
          additions: 0,
          deletions: 0,
          lines: [],
          symbols: [],
          category: "code",
        };
      } else {
        continue;
      }
    }

    if (/^new file mode/.test(line)) {
      current.status = "added";
      current.lines.push({ kind: "meta", content: line });
      continue;
    }
    if (/^deleted file mode/.test(line)) {
      current.status = "deleted";
      current.lines.push({ kind: "meta", content: line });
      continue;
    }
    if (/^rename from /.test(line) || /^rename to /.test(line)) {
      current.status = "renamed";
      current.lines.push({ kind: "meta", content: line });
      continue;
    }
    if (/^Binary files /.test(line)) {
      current.status = "binary";
      current.lines.push({ kind: "meta", content: line });
      continue;
    }
    if (/^index\s+/.test(line)) {
      current.lines.push({ kind: "meta", content: line });
      continue;
    }
    if (/^---\s+/.test(line)) {
      if (line.includes("/dev/null")) {
        current.status = "added";
      }
      current.lines.push({ kind: "meta", content: line });
      continue;
    }
    if (/^\+\+\+\s+/.test(line)) {
      const m = line.match(/^\+\+\+\s+(?:b\/)?(.+)$/);
      if (m && m[1] === "/dev/null") {
        current.status = "deleted";
      } else if (m && m[1] !== "dev/null" && (current.path === "patch" || current.path === "changes")) {
        current.path = m[1];
      }
      current.lines.push({ kind: "meta", content: line });
      continue;
    }

    const hunk = line.match(/^@@\s+-(\d+)(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s+@@/);
    if (hunk) {
      oldLineNum = parseInt(hunk[1], 10);
      newLineNum = parseInt(hunk[2], 10);
      current.lines.push({ kind: "hunk", content: line });
      continue;
    }

    if (line.startsWith("+")) {
      const content = line.slice(1);
      current.additions += 1;
      current.lines.push({ kind: "add", content, newLine: newLineNum || undefined });
      if (newLineNum) newLineNum += 1;
      addedCodeLines.push(content);
      for (const s of extractSymbolsFromLine(content)) {
        globalSymbols.add(s);
        if (!current.symbols.includes(s)) current.symbols.push(s);
      }
    } else if (line.startsWith("-")) {
      const content = line.slice(1);
      current.deletions += 1;
      current.lines.push({ kind: "del", content, oldLine: oldLineNum || undefined });
      if (oldLineNum) oldLineNum += 1;
      deletedCodeLines.push(content);
      for (const s of extractSymbolsFromLine(content)) {
        if (!current.symbols.includes(s)) current.symbols.push(s);
      }
    } else {
      const content = line.startsWith(" ") ? line.slice(1) : line;
      current.lines.push({
        kind: "context",
        content,
        oldLine: oldLineNum || undefined,
        newLine: newLineNum || undefined,
      } satisfies DiffLine);
      if (oldLineNum) oldLineNum += 1;
      if (newLineNum) newLineNum += 1;
    }
  }

  pushCurrent();

  const totalAdditions = files.reduce((sum, f) => sum + f.additions, 0);
  const totalDeletions = files.reduce((sum, f) => sum + f.deletions, 0);
  const categories = files.map((f) => f.category);
  const hasTests = categories.includes("test");
  const hasDocs = categories.includes("docs");
  const nonMetaFiles = files.filter((f) => !["test", "docs"].includes(f.category));
  const addedBlob = addedCodeLines.join("\n").toLowerCase();
  const deletedBlob = deletedCodeLines.join("\n").toLowerCase();

  let suggestedType: CommitType = "chore";

  if (files.length > 0 && categories.every((c) => c === "docs")) {
    suggestedType = "docs";
  } else if (files.length > 0 && categories.every((c) => c === "test")) {
    suggestedType = "test";
  } else if (files.length > 0 && categories.every((c) => c === "ci")) {
    suggestedType = "ci";
  } else if (files.length > 0 && categories.every((c) => c === "style")) {
    suggestedType = "style";
  } else if (files.length > 0 && categories.every((c) => c === "build")) {
    suggestedType = "build";
  } else if (/\b(usememo|usecallback|react\.memo|cache|memoize|contain-content|debounce|throttle|lazy|virtual|batch)\b/.test(addedBlob)) {
    suggestedType = "perf";
  } else if (
    nonMetaFiles.some((f) => f.status === "added") ||
    /\bexport\s+(async\s+)?function\b|\bexport\s+const\b|\bexport\s+class\b/.test(addedCodeLines.join("\n"))
  ) {
    // Check if it looks more like a bug fix with guard clauses rather than brand new feature
    if (
      !nonMetaFiles.some((f) => f.status === "added") &&
      /\b(throw new|catch|if\s*\(!|!==|error|invalid|null|undefined|fallback)\b/.test(addedBlob) &&
      totalAdditions < 25
    ) {
      suggestedType = "fix";
    } else {
      suggestedType = "feat";
    }
  } else if (
    /\b(fix|bug|error|null|undefined|invalid|catch|try\s*\{|abortcontroller|guard|sanitize|escape|timeout|retry|if\s*\(!)\b/.test(
      addedBlob
    )
  ) {
    suggestedType = "fix";
  } else if (
    files.some((f) => f.status === "renamed") ||
    (totalDeletions > 0 && Math.abs(totalAdditions - totalDeletions) <= Math.max(4, totalDeletions * 0.45))
  ) {
    suggestedType = "refactor";
  } else if (totalAdditions > 0 && totalDeletions === 0) {
    suggestedType = "feat";
  }

  const deletedExports = [...deletedBlob.matchAll(/export\s+(?:async\s+)?(?:function|const|class|type|interface)\s+([a-z0-9_]+)/g)].map(
    (m) => m[1]
  );
  const addedExports = new Set(
    [...addedBlob.matchAll(/export\s+(?:async\s+)?(?:function|const|class|type|interface)\s+([a-z0-9_]+)/g)].map(
      (m) => m[1]
    )
  );
  const isBreakingSignal = deletedExports.some((name) => !addedExports.has(name));

  // Rich domain-specific signals (deps, SQL/Prisma migrations, API routes, .env)
  const signals: string[] = [];
  const suggestedScopes = extractScopesFromPaths(files.map((f) => f.path));
  let smartSubject: string | undefined;

  const pkgFile = files.find((f) => /(^|\/)package\.json$/.test(f.path.toLowerCase()));
  if (pkgFile) {
    const depRe = /^\s*"([@a-z0-9._/-]+)"\s*:\s*"[\^~>=<]*([0-9][0-9a-zA-Z.+-]*)"/i;
    const addedDeps = new Map<string, string>();
    const removedDeps = new Map<string, string>();
    for (const l of pkgFile.lines) {
      if (l.kind !== "add" && l.kind !== "del") continue;
      const m = l.content.match(depRe);
      if (!m) continue;
      if (["name", "version", "private", "main", "module"].includes(m[1])) continue;
      if (l.kind === "add") addedDeps.set(m[1], m[2]);
      else removedDeps.set(m[1], m[2]);
    }
    const bumped = [...addedDeps.entries()].filter(([name, ver]) => {
      const oldVer = removedDeps.get(name);
      return oldVer && oldVer !== ver;
    });
    const newlyAdded = [...addedDeps.keys()].filter((name) => !removedDeps.has(name));
    const removed = [...removedDeps.keys()].filter((name) => !addedDeps.has(name));

    if (bumped.length > 0 || newlyAdded.length > 0 || removed.length > 0) {
      signals.push("deps");
      if (!suggestedScopes.includes("deps")) suggestedScopes.unshift("deps");
      if (files.every((f) => f.category === "build")) {
        suggestedType = "build";
        if (bumped.length === 1 && newlyAdded.length === 0 && removed.length === 0) {
          smartSubject = `bump ${bumped[0][0]} to ${bumped[0][1]}`;
        } else if (newlyAdded.length === 1 && bumped.length === 0 && removed.length === 0) {
          smartSubject = `add ${newlyAdded[0]} dependency`;
        } else if (removed.length === 1 && bumped.length === 0 && newlyAdded.length === 0) {
          smartSubject = `remove ${removed[0]} dependency`;
        } else if (bumped.length > 1) {
          smartSubject = `bump ${bumped.length} dependencies`;
        } else {
          smartSubject = "update package dependencies";
        }
      }
    }
  }

  const dbFiles = files.filter((f) => f.category === "db");
  if (dbFiles.length > 0) {
    signals.push("db-migration");
    if (!suggestedScopes.includes("db")) suggestedScopes.unshift("db");
    const hasDrop = /\b(drop\s+table|drop\s+column|alter\s+table.*drop)\b/i.test(addedBlob);
    if (files.every((f) => f.category === "db")) {
      suggestedType = dbFiles.some((f) => f.status === "added") ? "feat" : "refactor";
      const fileStem = dbFiles[0].path.split("/").pop()?.replace(/\.[a-z0-9]+$/i, "") || "schema";
      smartSubject = hasDrop
        ? `drop legacy schema objects in ${fileStem}`
        : dbFiles.some((f) => f.status === "added")
        ? `add ${fileStem} database migration`
        : `update database schema in ${fileStem}`;
    }
  }

  const envFiles = files.filter((f) => f.category === "env");
  if (envFiles.length > 0) {
    signals.push("env-config");
    if (!suggestedScopes.includes("env")) suggestedScopes.unshift("env");
    if (files.every((f) => f.category === "env")) {
      suggestedType = "chore";
      const envKeys = envFiles
        .flatMap((f) =>
          f.lines
            .filter((l) => l.kind === "add")
            .map((l) => l.content.match(/^([A-Z][A-Z0-9_]{2,})=/)?.[1])
            .filter((k): k is string => Boolean(k))
        );
      smartSubject =
        envKeys.length === 1
          ? `add ${envKeys[0]} environment variable`
          : "update environment variable configuration";
    }
  }

  const apiFiles = files.filter((f) => f.category === "api");
  if (apiFiles.length > 0) {
    signals.push("api-route");
    if (!suggestedScopes.includes("api")) suggestedScopes.unshift("api");
    if (files.every((f) => f.category === "api" || f.category === "test")) {
      const routePath = apiFiles[0].path
        .replace(/^.*\/api\//, "/api/")
        .replace(/\/route\.[tj]sx?$/, "")
        .replace(/\.[tj]sx?$/, "");
      if (apiFiles[0].status === "added") {
        suggestedType = "feat";
        smartSubject = `add ${routePath} API route`;
      } else if (apiFiles[0].status === "deleted") {
        suggestedType = "refactor";
        smartSubject = `remove ${routePath} API route`;
      } else {
        smartSubject = `update ${routePath} API handler`;
      }
    }
  }

  return {
    files,
    totalFiles: files.length,
    totalAdditions,
    totalDeletions,
    suggestedType,
    suggestedScopes: suggestedScopes.slice(0, 5),
    symbols: [...globalSymbols].slice(0, 8),
    isBreakingSignal: isBreakingSignal || (dbFiles.length > 0 && /\bdrop\s+(table|column)\b/i.test(addedBlob)),
    hasTests,
    hasDocs,
    signals,
    smartSubject,
  };
}
