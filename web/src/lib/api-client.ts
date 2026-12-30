export type ApiSuccessResponse<T = Record<string, never>> = {
  success: true;
  message: string;
  data: T;
};

export type ApiErrorResponse = {
  success: false;
  message: string;
  errors: Record<string, string[]>;
};

export type ApiFieldErrors = Record<string, string>;

export class ApiError extends Error {
  public readonly status?: number;
  public readonly fields: ApiFieldErrors;
  public readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    options?: {
      status?: number;
      fields?: ApiFieldErrors;
      retryAfterSeconds?: number;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status;
    this.fields = options?.fields ?? {};
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

export type ApiRequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  accessToken?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  headers?: Record<string, string>;
};

const DEFAULT_TIMEOUT_MS = 15_000;

function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  const base = configured || "/api/v1";
  return base.replace(/\/+$/, "");
}

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

function extractText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .join(" ")
      .trim();
  }
  return "";
}

export function parseRetryAfter(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    return Number.isSafeInteger(seconds) ? Math.max(0, seconds) : undefined;
  }

  const parsedMs = Date.parse(trimmed);
  if (Number.isNaN(parsedMs)) return undefined;
  const deltaSeconds = Math.ceil((parsedMs - Date.now()) / 1000);
  return Math.max(0, deltaSeconds);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toApiError(status: number, body: unknown, retryAfterHeader: string | null): ApiError {
  const fallback = `The server returned an error (${status}).`;
  const fields: ApiFieldErrors = Object.create(null);
  let detail = "";

  if (isRecord(body)) {
    const isEnvelope = body.success === false && typeof body.message === "string";
    if (isEnvelope) {
      detail = extractText(body.message);
    }

    const rawErrors = isEnvelope
      ? body.errors
      : status < 500
        ? body
        : null;

    if (isRecord(rawErrors)) {
      for (const [key, value] of Object.entries(rawErrors)) {
        const text = extractText(value);
        if (!text) continue;
        if (key === "detail" || key === "non_field_errors") {
          detail = [detail, text].filter(Boolean).join(" ");
        } else {
          fields[key] = text;
        }
      }
    }
  }

  return new ApiError(detail || fallback, {
    status,
    fields,
    retryAfterSeconds: parseRetryAfter(retryAfterHeader),
  });
}

function isSuccessEnvelope<T>(body: unknown): body is ApiSuccessResponse<T> {
  return (
    isRecord(body) &&
    body.success === true &&
    typeof body.message === "string" &&
    "data" in body
  );
}

/**
 * Typed HTTP client for Killit's `/api/v1/` backend.
 * Preserves `{ success, message, data }` / `{ success, message, errors }`
 * envelopes and `Retry-After` headers without logging sensitive values.
 */
export async function apiRequest<T = Record<string, never>>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiSuccessResponse<T>> {
  const {
    method = "GET",
    body,
    accessToken,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers: customHeaders,
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeoutMs);

  const forwardAbort = () => controller.abort(signal?.reason);
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw signal.reason ?? new DOMException("Aborted", "AbortError");
    }
    signal.addEventListener("abort", forwardAbort, { once: true });
  }

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  try {
    const response = await fetch(buildUrl(path), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const payload: unknown = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      throw toApiError(response.status, payload, response.headers.get("retry-after"));
    }

    if (!isSuccessEnvelope<T>(payload)) {
      throw new ApiError("The server returned an unexpected response format.", {
        status: response.status,
      });
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new ApiError("The request timed out. Please try again.");
    }

    if (signal?.aborted) {
      throw error;
    }

    throw new ApiError("Cannot reach the server. Check your connection and try again.");
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", forwardAbort);
  }
}

export function apiGet<T = Record<string, never>>(
  path: string,
  options?: Omit<ApiRequestOptions, "method" | "body">,
) {
  return apiRequest<T>(path, { ...options, method: "GET" });
}

export function apiPost<T = Record<string, never>>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, "method" | "body">,
) {
  return apiRequest<T>(path, { ...options, method: "POST", body });
}

export function apiPatch<T = Record<string, never>>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, "method" | "body">,
) {
  return apiRequest<T>(path, { ...options, method: "PATCH", body });
}

