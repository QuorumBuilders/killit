"use client";

import { Monitor, Moon, Sun } from "lucide-react";

import {
  type ThemePreference,
  useThemePreference,
} from "@/components/theme-provider";

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "system", label: "System", Icon: Monitor },
  { value: "dark", label: "Dark", Icon: Moon },
];

export function ThemeToggle() {
  const { preference, setPreference } = useThemePreference();

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="inline-flex items-center rounded-pill border border-border bg-sunken p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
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
              "inline-flex h-11 w-11 items-center justify-center rounded-pill transition-colors duration-150 ease-out sm:w-auto sm:gap-1.5 sm:px-3",
              active
                ? "bg-surface text-text shadow-[var(--shadow-1)]"
                : "text-muted hover:text-text",
            ].join(" ")}
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only sm:text-[13px] sm:font-medium">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

