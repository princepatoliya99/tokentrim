"use client";

import { Moon, Sun } from "lucide-react";
import * as React from "react";

type Theme = "light" | "dark";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // The command palette can also flip the theme; stay in sync with it.
  window.addEventListener("tokentrim-theme-change", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("tokentrim-theme-change", listener);
  };
}

function getSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return "light";
}

/**
 * Animated sun/moon toggle. Persists to localStorage; initial theme is set
 * before paint by the inline script in app/layout.tsx (no FOUC).
 */
export function ThemeToggle() {
  const theme = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isDark = theme === "dark";

  function toggle() {
    const next: Theme = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("tokentrim-theme", next);
    } catch {
      /* storage unavailable — theme still applies for this session */
    }
    listeners.forEach((listener) => listener());
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={isDark}
      className="relative flex size-11 items-center justify-center overflow-hidden rounded-control border border-line bg-card text-ink hover:border-muted"
    >
      <span
        aria-hidden
        className="transition-transform duration-300 ease-out"
        style={{ transform: isDark ? "translateY(0)" : "translateY(150%)" }}
      >
        <Sun className="size-5" />
      </span>
      <span
        aria-hidden
        className="absolute transition-transform duration-300 ease-out"
        style={{ transform: isDark ? "translateY(-150%)" : "translateY(0)" }}
      >
        <Moon className="size-5" />
      </span>
    </button>
  );
}
