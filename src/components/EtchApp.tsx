"use client";

import { useCallback, useEffect, useState, type MouseEvent } from "react";
import { ArrowDown, Check, Menu, X } from "lucide-react";
import { EXAMPLE_PRESETS, type ExamplePreset } from "@/lib/presets";
import type { AiSettings, GenerateResult, HistoryItem } from "@/lib/types";
import { AiSettingsModal } from "./AiSettingsModal";
import { CliSection } from "./CliSection";
import { CommitStudio } from "./CommitStudio";
import { HistoryDrawer } from "./HistoryDrawer";
import { EtchLogo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { UserGuideModal, UserGuideSection } from "./UserGuide";

const STORAGE_HISTORY_KEY = "etch_history_v1";
const STORAGE_AI_KEY = "etch_ai_settings_v1";
const STORAGE_THEME_KEY = "etch_theme_v1";

const NAV_LINKS = [
  { href: "#workbench", label: "Desk" },
  { href: "#how", label: "How it works" },
  { href: "#guide", label: "Guide" },
  { href: "#agents", label: "Agents" },
];

const STICKY_STEPS = [
  {
    num: "01",
    title: "Toss in the mess",
    body: "Scribble what changed in plain English, paste a raw `git diff --staged`, or drop in `git log --oneline`.",
    bg: "var(--note-bg)",
    tilt: "-rotate-1",
  },
  {
    num: "02",
    title: "Let etch shape it",
    body: "Picks the right type, scope, imperative verb, and body — and stamps a live 0–100 quality seal on your edit.",
    bg: "var(--note-bg-2)",
    tilt: "rotate-[0.8deg]",
  },
  {
    num: "03",
    title: "Copy & ship happy",
    body: "Grab plain text, escaped Bash or PowerShell `git commit` commands, PR checklists, or grouped release notes.",
    bg: "var(--note-bg-3)",
    tilt: "-rotate-[0.6deg]",
  },
];

const EXTRAS = [
  {
    num: "A",
    color: "var(--accent)",
    title: "Visual Diff Reader",
    desc: "Parses multi-file diffs with colored line numbers, file chips, exported symbols, and scope suggestions.",
  },
  {
    num: "B",
    color: "var(--teal)",
    title: "Stamped Quality Seal",
    desc: "Flags past-tense verbs, trailing periods, scope formatting, and 50/72-char header limits live.",
  },
  {
    num: "C",
    color: "var(--brass)",
    title: "PR Notes & Changelogs",
    desc: "Draft full Pull Request checklists with risk tags, or group commit logs into downloadable release notes.",
  },
  {
    num: "D",
    color: "var(--accent)",
    title: "Works Offline + BYOK",
    desc: "Zero signup and zero API keys required. Optionally plug in Groq, OpenAI, or Gemini with safe local fallback.",
  },
];

export function EtchApp() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [aiSettings, setAiSettings] = useState<AiSettings>({
    provider: "local",
    apiKey: "",
    model: "etch-local",
  });
  const [pendingPreset, setPendingPreset] = useState<ExamplePreset | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      }
      const savedHistory = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (savedHistory) setHistory(JSON.parse(savedHistory) as HistoryItem[]);
      const savedAi = localStorage.getItem(STORAGE_AI_KEY);
      if (savedAi) setAiSettings(JSON.parse(savedAi) as AiSettings);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Global `?` shortcut to open Quick Guide (ignore when typing inside fields)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditing =
        tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable;
      if (e.key === "?" && !isEditing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setGuideOpen((open) => !open);
      } else if (e.key === "Escape") {
        setGuideOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    const id = window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2200);
    return () => window.clearTimeout(id);
  }, []);

  const toggleTheme = useCallback(
    (e?: MouseEvent<HTMLButtonElement>) => {
      const next = theme === "dark" ? "light" : "dark";
      const applyTheme = () => {
        setTheme(next);
        document.documentElement.setAttribute("data-theme", next);
        try {
          localStorage.setItem(STORAGE_THEME_KEY, next);
        } catch {
          // ignore
        }
      };

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (!doc.startViewTransition || prefersReduced) {
        applyTheme();
        return;
      }

      const x = e ? e.clientX : window.innerWidth - 64;
      const y = e ? e.clientY : 32;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = doc.startViewTransition(() => {
        applyTheme();
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          // ignore animation errors
        });
    },
    [theme]
  );

  const handleSaveAiSettings = (next: AiSettings) => {
    setAiSettings(next);
    try {
      localStorage.setItem(STORAGE_AI_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    notify(next.provider === "local" ? "Using local engine" : `Connected ${next.provider}`);
  };

  const handleSaveToHistory = useCallback(
    (result: GenerateResult, message: string, inputPreview: string, score?: number) => {
      const entry: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mode: result.mode,
        message,
        type: result.inferredType,
        scope: result.inferredScope,
        inputPreview,
        engine: result.engine,
        score,
        pinned: false,
        createdAt: Date.now(),
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 50);
        try {
          localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const persistHistory = (next: HistoryItem[]) => {
    setHistory(next);
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const loadSample = (preset: ExamplePreset) => {
    setPendingPreset(preset);
    document.getElementById("workbench")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen relative flex flex-col desk-mat">
      {/* Header */}
      <header
        className="sticky top-0 z-30 h-16 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border)",
          background:
            theme === "dark" ? "rgba(15, 19, 28, 0.8)" : "rgba(250, 245, 236, 0.84)",
        }}
      >
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a href="#" className="inline-flex items-center gap-2.5 shrink-0 group">
            <EtchLogo className="w-8 h-8 transition-transform duration-200 group-hover:-rotate-6" />
            <span className="font-display text-2xl font-bold tracking-tight" style={{ color: "var(--fg)" }}>
              etch
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3.5 py-1.5 rounded-full text-sm font-medium transition-opacity hover:opacity-100 opacity-75"
                style={{ color: "var(--fg)" }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="Open quick guide (?)"
              title="How to use everything (?)"
              className="w-8 h-8 rounded-full border inline-flex items-center justify-center font-mono text-xs font-bold cursor-pointer transition-colors hover:opacity-80"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--surface)",
                color: "var(--brass)",
              }}
            >
              ?
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono text-[11px] cursor-pointer transition-colors hover:opacity-80"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--surface)",
                color: "var(--fg-muted)",
              }}
            >
              log
              <span
                className="px-1.5 rounded-full text-[10px] font-bold"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                {history.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-xl border cursor-pointer"
              style={{
                borderColor: "var(--border-strong)",
                background: "var(--surface)",
                color: "var(--fg)",
              }}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            className="md:hidden border-b px-4 py-3 space-y-2 shadow-lg"
            style={{ background: "var(--surface)", borderColor: "var(--border-strong)" }}
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-sm font-medium"
                style={{ color: "var(--fg)" }}
              >
                {link.label}
              </a>
            ))}
            <div className="flex items-center gap-3 pt-2 border-t text-xs font-mono" style={{ borderColor: "var(--border)" }}>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setHistoryOpen(true);
                }}
                style={{ color: "var(--fg-muted)" }}
              >
                log ({history.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSettingsOpen(true);
                }}
                style={{ color: "var(--fg-muted)" }}
              >
                engine
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 relative z-20">
        {/* Playful Studio Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-12 sm:pt-16 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              <h1
                className="font-display font-extrabold text-[34px] sm:text-5xl lg:text-[62px] tracking-[-0.03em] leading-[1.06]"
                style={{ color: "var(--fg)" }}
              >
                Turn messy diffs into{" "}
                <span className="relative inline-block">
                  <span style={{ color: "var(--accent)" }}>commits worth</span>
                  {/* Hand-drawn playful squiggle underline */}
                  <svg
                    viewBox="0 0 260 16"
                    className="w-full h-3.5 -mt-1 pointer-events-none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 10 Q 32 2, 65 9 T 130 9 T 195 9 T 257 8"
                      fill="none"
                      stroke="var(--brass)"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{" "}
                reading.
              </h1>

              <p className="text-base sm:text-lg max-w-xl leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                Pull up to the desk, paste your raw changes, and walk away with crisp Conventional Commits, PR checklists, and release changelogs — no API key required.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <a
                  href="#workbench"
                  className="btn-stamp px-6 py-3 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-2"
                >
                  Start Writing
                  <ArrowDown className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => loadSample(EXAMPLE_PRESETS[3])}
                  className="px-5 py-3 rounded-xl text-sm font-semibold border cursor-pointer transition-transform hover:-translate-y-0.5 text-center"
                  style={{
                    borderColor: "var(--border-strong)",
                    background: "var(--surface)",
                    color: "var(--fg)",
                  }}
                >
                  Try a Sample Diff
                </button>
              </div>
            </div>

            {/* Pinned tactile index card with masking tape */}
            <div className="hidden lg:block lg:col-span-4">
              <div
                className="relative rounded-2xl border p-5 -rotate-2 hover:rotate-0 transition-transform duration-300"
                style={{
                  borderColor: "var(--border-strong)",
                  background: "var(--note-bg)",
                  boxShadow: "var(--card-shadow)",
                }}
              >
                {/* Masking tape strip */}
                <div className="tape-strip w-20 h-5 rounded-sm absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-3" />
                <div className="flex items-center justify-between font-mono text-[10px] mb-3" style={{ color: "var(--fg-muted)" }}>
                  <span>BEFORE</span>
                  <span style={{ color: "var(--bad)" }}>× sloppy</span>
                </div>
                <div className="font-mono text-xs line-through opacity-65 mb-4" style={{ color: "var(--fg)" }}>
                  git commit -m &quot;fixed stuff idk&quot;
                </div>
                <div className="border-t pt-3 space-y-2" style={{ borderColor: "var(--border-strong)" }}>
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span style={{ color: "var(--fg-muted)" }}>AFTER</span>
                    <span className="font-bold" style={{ color: "var(--good)" }}>98/100 · A+</span>
                  </div>
                  <div className="font-mono text-xs font-semibold" style={{ color: "var(--fg)" }}>
                    <span style={{ color: "var(--accent)" }}>fix(auth)</span>: guard expired refresh token
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* THE WORKBENCH WITH FILE-FOLDER TABS */}
        <section id="workbench" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 scroll-mt-20">
          <CommitStudio
            aiSettings={aiSettings}
            onOpenAiSettings={() => setSettingsOpen(true)}
            onSaveToHistory={handleSaveToHistory}
            onNotify={notify}
            pendingPreset={pendingPreset}
            onPresetConsumed={() => setPendingPreset(null)}
            onOpenHistory={() => setHistoryOpen(true)}
            historyCount={history.length}
          />
        </section>

        {/* Pinned Sticky Notes Walkthrough */}
        <section id="how" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 scroll-mt-20">
          <div className="mb-10 max-w-xl">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--accent)" }}>
              How it works
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight mt-2" style={{ color: "var(--fg)" }}>
              Three steps off your plate.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STICKY_STEPS.map((note) => (
              <div
                key={note.num}
                className={`relative rounded-2xl border p-6 pt-8 space-y-3 transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 ${note.tilt}`}
                style={{
                  background: note.bg,
                  borderColor: "var(--border-strong)",
                  boxShadow: "var(--card-shadow)",
                }}
              >
                <div className="tape-strip w-16 h-4 rounded-sm absolute -top-2 left-1/2 -translate-x-1/2 rotate-2" />
                <span className="font-mono text-xs font-bold" style={{ color: "var(--accent)" }}>
                  {note.num}
                </span>
                <h3 className="font-display font-bold text-lg" style={{ color: "var(--fg)" }}>
                  {note.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {note.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Clean Creative Capabilities Shelf */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EXTRAS.map((item) => (
              <div
                key={item.num}
                className="rounded-2xl border p-5 space-y-2.5 transition-transform duration-200 hover:-translate-y-0.5"
                style={{
                  borderColor: "var(--border)",
                  background: "var(--surface)",
                }}
              >
                <div
                  className="w-8 h-8 rounded-full font-display font-extrabold text-sm flex items-center justify-center border"
                  style={{
                    borderColor: item.color,
                    color: item.color,
                    background: "var(--bg-recessed)",
                  }}
                >
                  {item.num}
                </div>
                <h3 className="font-display font-bold text-base" style={{ color: "var(--fg)" }}>
                  {item.title}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive searchable Field Guide */}
        <UserGuideSection />

        {/* Terminal & Hooks */}
        <CliSection onNotify={notify} />
      </main>

      {/* Structured Studio Footer */}
      <footer
        className="border-t mt-8 relative z-20"
        style={{ borderColor: "var(--border)", background: "var(--bg-desk)" }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12">
            {/* Brand Left */}
            <div className="md:col-span-6 space-y-4">
              <div className="flex items-center gap-3">
                <EtchLogo className="w-7 h-7" />
                <span
                  className="font-display font-bold text-xl tracking-tight"
                  style={{ color: "var(--fg)" }}
                >
                  etch
                </span>
                <span
                  className="h-4 w-px"
                  style={{ background: "var(--border-strong)" }}
                  aria-hidden="true"
                />
                <span
                  className="text-sm font-medium"
                  style={{ color: "var(--fg-muted)" }}
                >
                  Workbench
                </span>
              </div>

              <p
                className="text-sm leading-relaxed max-w-sm"
                style={{ color: "var(--fg-muted)" }}
              >
                The late-night commit workbench: clean Conventional Commits, visual diffs, PR notes, and agent skills.
              </p>
            </div>

            {/* Right 2 Columns */}
            <div className="md:col-span-6 grid grid-cols-2 gap-8 md:pl-16">
              <div className="space-y-3">
                <h4
                  className="text-xs font-semibold"
                  style={{ color: "var(--fg-subtle)" }}
                >
                  Workbench
                </h4>
                <ul className="space-y-2.5 text-sm font-medium">
                  <li>
                    <a
                      href="#workbench"
                      className="transition-opacity hover:opacity-70"
                      style={{ color: "var(--fg)" }}
                    >
                      Desk
                    </a>
                  </li>
                  <li>
                    <a
                      href="#how"
                      className="transition-opacity hover:opacity-70"
                      style={{ color: "var(--fg)" }}
                    >
                      How it works
                    </a>
                  </li>
                  <li>
                    <a
                      href="#guide"
                      className="transition-opacity hover:opacity-70"
                      style={{ color: "var(--fg)" }}
                    >
                      Field guide
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setHistoryOpen(true)}
                      className="transition-opacity hover:opacity-70 cursor-pointer"
                      style={{ color: "var(--fg)" }}
                    >
                      Logbook
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h4
                  className="text-xs font-semibold"
                  style={{ color: "var(--fg-subtle)" }}
                >
                  Agents &amp; API
                </h4>
                <ul className="space-y-2.5 text-sm font-medium">
                  <li>
                    <a
                      href="/llms.txt"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-opacity hover:opacity-70"
                      style={{ color: "var(--fg)" }}
                    >
                      llms.txt
                    </a>
                  </li>
                  <li>
                    <a
                      href="/skill.md"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-opacity hover:opacity-70"
                      style={{ color: "var(--fg)" }}
                    >
                      skill.md
                    </a>
                  </li>
                  <li>
                    <a
                      href="#agents"
                      className="transition-opacity hover:opacity-70"
                      style={{ color: "var(--fg)" }}
                    >
                      Agent setup
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="transition-opacity hover:opacity-70 cursor-pointer"
                      style={{ color: "var(--fg)" }}
                    >
                      Engine settings
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div
            className="pt-6 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
            style={{ borderColor: "var(--border)", color: "var(--fg-subtle)" }}
          >
            <span>© 2026 etch</span>

            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="cursor-pointer transition-opacity hover:opacity-80"
                style={{ color: "var(--fg-muted)" }}
              >
                Quick guide (?)
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="cursor-pointer transition-opacity hover:opacity-80"
                style={{ color: "var(--fg-muted)" }}
              >
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
            </div>

            <span>etch Workbench · Built for clean git history</span>
          </div>
        </div>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        items={history}
        onTogglePin={(id) =>
          persistHistory(
            history.map((it) => (it.id === id ? { ...it, pinned: !it.pinned } : it))
          )
        }
        onDelete={(id) => persistHistory(history.filter((it) => it.id !== id))}
        onClearAll={() => {
          persistHistory([]);
          notify("Cleared commit log");
        }}
        onRestore={(item) => {
          setHistoryOpen(false);
          navigator.clipboard?.writeText(item.message);
          notify("Copied entry from log");
        }}
        onNotify={notify}
      />

      <AiSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={aiSettings}
        onSave={handleSaveAiSettings}
      />

      <UserGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 flex justify-center sm:justify-end pointer-events-none">
          <div
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-xl max-w-full"
            style={{
              borderColor: "var(--accent)",
              background: "var(--surface)",
              color: "var(--fg)",
            }}
          >
            <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--good)" }} />
            <span className="truncate">{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
