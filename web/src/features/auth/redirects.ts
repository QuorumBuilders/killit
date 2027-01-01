const AUTH_ENTRY_PATHS = new Set([
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
]);
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;
const ENCODED_SEPARATOR_REGEX = /%(?:2f|5c)/i;
const DUMMY_ORIGIN = "https://killit.local";

function isAuthEntryPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  if (AUTH_ENTRY_PATHS.has(normalized)) {
    return true;
  }

  try {
    const decoded = decodeURIComponent(normalized).replace(/\/+$/, "") || "/";
    return AUTH_ENTRY_PATHS.has(decoded);
  } catch {
    return true;
  }
}

/**
 * Validates an internal redirect target (such as `?next=...`) to prevent
 * open redirects and redirect loops back into authentication entry routes.
 */
export function getSafeRedirectPath(
  raw: string | null | undefined,
  fallback = "/",
): string {
  if (!raw || typeof raw !== "string") {
    return fallback;
  }

  if (
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\") ||
    CONTROL_CHAR_REGEX.test(raw) ||
    ENCODED_SEPARATOR_REGEX.test(raw)
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(raw, DUMMY_ORIGIN);
  } catch {
    return fallback;
  }

  if (parsed.origin !== DUMMY_ORIGIN) {
    return fallback;
  }

  if (isAuthEntryPath(parsed.pathname)) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
