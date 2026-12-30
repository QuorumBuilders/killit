"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { useThemePreference } from "@/components/theme-provider";

const OPTIONS = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
] as const;

function subscribeSystemTheme(listener: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function getSystemDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getServerSystemDark(): boolean {
  return false;
}

export function ThemeToggle() {
  const { preference, setPreference } = useThemePreference();
  const systemDark = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemDark,
    getServerSystemDark,
  );
  const effectiveTheme =
    preference === "system" ? (systemDark ? "dark" : "light") : preference;

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="inline-flex items-center rounded-pill border border-border bg-sunken p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = effectiveTheme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${label} theme`}
            title={`${label} theme`}
            onClick={() => setPreference(value)}
            className={[
              "inline-flex h-11 w-11 items-center justify-center rounded-pill transition-colors duration-150 ease-out",
              active
                ? "bg-surface text-text shadow-[var(--shadow-1)]"
                : "text-muted hover:text-text",
            ].join(" ")}
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
