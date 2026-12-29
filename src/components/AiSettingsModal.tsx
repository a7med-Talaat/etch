"use client";

import { Eye, EyeOff, X } from "lucide-react";
import { useState } from "react";
import { AI_PROVIDER_MODELS } from "@/lib/presets";
import type { AiProvider, AiSettings } from "@/lib/types";

interface AiSettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AiSettings;
  onSave: (next: AiSettings) => void;
}

const PROVIDERS: { id: AiProvider; name: string; desc: string }[] = [
  {
    id: "local",
    name: "etch local engine",
    desc: "Deterministic diff parser & synthesizer. Zero keys, instant, private.",
  },
  {
    id: "groq",
    name: "Groq",
    desc: "Optional LLaMA / Qwen inference using your own API key.",
  },
  {
    id: "openai",
    name: "OpenAI",
    desc: "Optional GPT-4o mini / GPT-4.1 mini using your own API key.",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    desc: "Optional Gemini 2.5 Flash using your own API key.",
  },
];

export function AiSettingsModal({
  open,
  onClose,
  settings,
  onSave,
}: AiSettingsModalProps) {
  const [draft, setDraft] = useState<AiSettings>(settings);
  const [showKey, setShowKey] = useState(false);

  if (!open) return null;

  const externalMeta =
    draft.provider !== "local" ? AI_PROVIDER_MODELS[draft.provider] : null;

  const handleSelectProvider = (provider: AiProvider) => {
    setDraft((prev) => ({
      provider,
      apiKey: provider === prev.provider ? prev.apiKey : "",
      model:
        provider === "local"
          ? "etch-local"
          : AI_PROVIDER_MODELS[provider].defaultModel,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl"
        style={{ background: "var(--surface)", borderColor: "var(--border-strong)" }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <h3 className="font-display font-bold text-lg" style={{ color: "var(--fg)" }}>
            Engine settings
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 cursor-pointer hover:opacity-75"
            style={{ color: "var(--fg-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PROVIDERS.map((p) => {
              const active = draft.provider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectProvider(p.id)}
                  className="text-left p-3.5 rounded-xl border transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? "var(--accent)" : "var(--border)",
                    background: active ? "var(--accent-soft)" : "var(--bg-recessed)",
                  }}
                >
                  <div className="font-mono text-xs font-medium" style={{ color: "var(--fg)" }}>
                    {active ? "● " : "○ "}
                    {p.name}
                  </div>
                  <p className="text-[11px] mt-1 leading-snug" style={{ color: "var(--fg-muted)" }}>
                    {p.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {externalMeta && (
            <div
              className="p-4 rounded-xl border space-y-3"
              style={{ borderColor: "var(--border)", background: "var(--bg-recessed)" }}
            >
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--fg-subtle)" }}>
                  {externalMeta.label} API key
                </label>
                <div className="relative">
                  <input
                    type={showKey ? "text" : "password"}
                    value={draft.apiKey}
                    onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                    placeholder={externalMeta.placeholder}
                    className="w-full pl-3 pr-9 py-2 font-mono text-xs border"
                    style={{
                      borderColor: "var(--border)",
                      background: "var(--bg-sheet)",
                      color: "var(--fg)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    style={{ color: "var(--fg-subtle)" }}
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--fg-subtle)" }}>
                  Model
                </label>
                <select
                  value={draft.model}
                  onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
                  className="w-full px-3 py-2 font-mono text-xs border cursor-pointer"
                  style={{
                    borderColor: "var(--border)",
                    background: "var(--bg-sheet)",
                    color: "var(--fg)",
                  }}
                >
                  {externalMeta.models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] leading-relaxed" style={{ color: "var(--fg-subtle)" }}>
                Keys stay in browser <code className="font-mono">localStorage</code>. If the provider fails or rate-limits, etch falls back cleanly to the local engine.
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-mono text-[11px] border cursor-pointer"
              style={{ borderColor: "var(--border)", color: "var(--fg-muted)" }}
            >
              cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="btn-stamp px-4 py-2 rounded-xl font-display font-bold text-xs cursor-pointer"
            >
              save settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
