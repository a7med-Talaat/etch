import type { HistoryItem } from "./types";

function escapeDoubleQuotes(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\$/g, "\\$").replace(/`/g, "\\`");
}

function escapePowerShell(text: string): string {
  return text.replace(/"/g, '`"').replace(/\$/g, "`$");
}

export function formatGitCommand(message: string, shell: "bash" | "powershell" = "bash"): string {
  const sections = message
    .trim()
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sections.length === 0) return 'git commit -m ""';

  const esc = shell === "powershell" ? escapePowerShell : escapeDoubleQuotes;
  return `git commit ${sections.map((s) => `-m "${esc(s)}"`).join(" ")}`;
}

export function formatAsPrBullet(message: string): string {
  const header = message.trim().split("\n")[0] ?? "";
  return `- ${header}`;
}

export function exportHistoryAsMarkdown(items: HistoryItem[]): string {
  const lines = [
    "# etch — Commit History",
    "",
    `Exported on ${new Date().toISOString().slice(0, 10)} (${items.length} entries)`,
    "",
    ...items.map((item) => {
      const header = item.message.split("\n")[0] ?? item.message;
      const date = new Date(item.createdAt).toLocaleDateString();
      return `- \`${header}\` — *${date}* (${item.mode})`;
    }),
  ];
  return lines.join("\n");
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 45) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
