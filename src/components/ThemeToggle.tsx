"use client";

import { Moon, Sun } from "lucide-react";
import type { MouseEvent } from "react";

interface ThemeToggleProps {
  theme: "dark" | "light";
  onToggle: (e?: MouseEvent<HTMLButtonElement>) => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="relative w-8 h-8 rounded-full border inline-flex items-center justify-center overflow-hidden cursor-pointer transition-colors hover:opacity-85"
      style={{
        borderColor: "var(--border-strong)",
        background: "var(--surface)",
        color: isDark ? "var(--brass)" : "var(--accent)",
      }}
    >
      <Sun
        className="w-4 h-4 absolute transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: isDark
            ? "rotate(90deg) scale(0)"
            : "rotate(0deg) scale(1)",
          opacity: isDark ? 0 : 1,
        }}
      />
      <Moon
        className="w-4 h-4 absolute transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: isDark
            ? "rotate(0deg) scale(1)"
            : "rotate(-90deg) scale(0)",
          opacity: isDark ? 1 : 0,
        }}
      />
    </button>
  );
}
