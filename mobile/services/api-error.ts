export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly fields: Record<string, string> = {},
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function errorText(value: unknown) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.filter((part) => typeof part === "string").join(" ").trim();
  return "";
}

export function retryAfterSeconds(header: unknown): number | undefined {
  if (typeof header !== "string" && typeof header !== "number") return undefined;
  const value = String(header).trim();
  const seconds = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  return Number.isSafeInteger(seconds) ? Math.max(0, seconds) : undefined;
}

export function httpError(status: number, body: unknown, retryHeader: unknown) {
  const fallback = `The server returned an error (${status}).`;
  const fields: Record<string, string> = Object.create(null);
  let detail = "";
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const envelope = "success" in body && body.success === false && "message" in body;
    if (envelope) detail = errorText(body.message);
    const errors = envelope ? ("errors" in body ? body.errors : null) : status < 500 ? body : null;
    for (const [name, value] of Object.entries(errors && typeof errors === "object" ? errors : {})) {
      const text = errorText(value);
      if (!text) continue;
      if (name === "detail" || name === "non_field_errors") detail = [detail, text].filter(Boolean).join(" ");
      else fields[name] = text;
    }
  }
  return new ApiError(detail || fallback, status, fields, retryAfterSeconds(retryHeader));
}
