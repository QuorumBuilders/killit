export const THEME_STORAGE_KEY = "killit.theme-preference";
export const THEME_PREFERENCES = ["light", "dark", "system"] as const;
export const DEFAULT_THEME_PREFERENCE = "system";

export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type ResolvedTheme = Exclude<ThemePreference, "system">;

export function parseThemePreference(value: unknown): ThemePreference {
  return value === "light" || value === "dark" ? value : DEFAULT_THEME_PREFERENCE;
}
