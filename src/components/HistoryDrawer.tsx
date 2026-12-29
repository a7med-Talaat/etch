"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, Pin, Search, Trash2, X } from "lucide-react";
import { exportHistoryAsMarkdown, formatRelativeTime } from "@/lib/formatters";
import { COMMIT_TYPE_MAP } from "@/lib/presets";
import type { HistoryItem } from "@/lib/types";

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  items: HistoryItem[];
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onRestore: (item: HistoryItem) => void;
  onNotify: (msg: string) => void;
}

export function HistoryDrawer({
  open,
  onClose,
  items,
  onTogglePin,
  onDelete,
  onClearAll,
  onRestore,
  onNotify,
}: HistoryDrawerProps) {
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (!q) return true;
      return (
        item.message.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.scope.toLowerCase().includes(q)
      );
    });
    return list.sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.createdAt - a.createdAt
    );
  }, [items, query]);

  if (!open) return null;

  const handleCopy = (item: HistoryItem) => {
    navigator.clipboard?.writeText(item.message);
    setCopiedId(item.id);
    onNotify("Copied from logbook");
    setTimeout(() => setCopiedId(null), 1400);
  };

  const handleExportMd = () => {
    const md = exportHistoryAsMarkdown(items);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "etch-history.md";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported etch-history.md");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative w-full max-w-md h-full border-l flex flex-col"
        style={{ background: "var(--bg-sheet)", borderColor: "var(--border-strong)" }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center gap-2.5">
            <h3 className="font-display font-bold text-lg" style={{ color: "var(--fg)" }}>
              Commit logbook
            </h3>
            <span className="font-mono text-[11px]" style={{ color: "var(--fg-subtle)" }}>
              [{items.length}]
            </span>
          </div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportMd}
                  title="Export Markdown"
                  className="p-1.5 cursor-pointer hover:opacity-75"
                  style={{ color: "var(--fg-muted)" }}
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClearAll}
                  title="Clear logbook"
                  className="p-1.5 cursor-pointer hover:opacity-75"
                  style={{ color: "var(--fg-muted)" }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 cursor-pointer hover:opacity-75"
              style={{ color: "var(--fg-muted)" }}
              aria-label="Close logbook"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--fg-subtle)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter commits, types, scopes…"
              className="w-full pl-9 pr-3 py-2 rounded-xl font-mono text-xs border"
              style={{
                borderColor: "var(--border)",
                background: "var(--bg-recessed)",
                color: "var(--fg)",
              }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y" style={{ borderColor: "var(--border)" }}>
          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="font-display font-bold text-base" style={{ color: "var(--fg)" }}>
                Nothing saved yet!
              </p>
              <p className="text-xs mt-1.5" style={{ color: "var(--fg-subtle)" }}>
                Every commit, PR note, and changelog you draft stays privately in this browser.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const meta = COMMIT_TYPE_MAP[item.type] ?? COMMIT_TYPE_MAP.chore;
              const header = item.message.split("\n")[0] ?? item.message;
              return (
                <div
                  key={item.id}
                  className="px-5 py-4 space-y-2 border-b"
                  style={{
                    borderColor: "var(--border)",
                    background: item.pinned ? "var(--accent-soft)" : "transparent",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 border ${meta.badgeClass}`}>
                        {item.type}
                      </span>
                      <span style={{ color: "var(--fg-subtle)" }}>{item.mode}</span>
                      {typeof item.score === "number" && (
                        <span style={{ color: "var(--good)" }}>{item.score}/100</span>
                      )}
                    </div>
                    <span style={{ color: "var(--fg-subtle)" }}>
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>

                  <p className="font-mono text-xs break-words leading-relaxed" style={{ color: "var(--fg)" }}>
                    {header}
                  </p>

                  <div className="flex items-center justify-between pt-1 font-mono text-[10px]">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        className="inline-flex items-center gap-1 cursor-pointer hover:opacity-75"
                        style={{ color: copiedId === item.id ? "var(--good)" : "var(--fg-muted)" }}
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        copy
                      </button>
                      <button
                        type="button"
                        onClick={() => onRestore(item)}
                        className="cursor-pointer hover:opacity-75"
                        style={{ color: "var(--fg-muted)" }}
                      >
                        use
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onTogglePin(item.id)}
                        title={item.pinned ? "Unpin" : "Pin"}
                        className="cursor-pointer"
                        style={{ color: item.pinned ? "var(--accent)" : "var(--fg-subtle)" }}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        title="Delete"
                        className="cursor-pointer hover:opacity-75"
                        style={{ color: "var(--fg-subtle)" }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
