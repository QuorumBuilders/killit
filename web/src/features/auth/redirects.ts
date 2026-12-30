const AUTH_ENTRY_PATHS = new Set(["/login", "/register", "/verify-email"]);
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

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
    CONTROL_CHAR_REGEX.test(raw)
  ) {
    return fallback;
  }

  const pathname = raw.split(/[?#]/, 1)[0];
  if (AUTH_ENTRY_PATHS.has(pathname)) {
    return fallback;
  }

  return raw;
}
