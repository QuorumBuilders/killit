import type { z } from "zod";

import { ApiError, type ApiFieldErrors } from "@/lib/api-client";

import { OTP_COOLDOWN_SECONDS } from "./schemas";

export type MappedAuthError = {
  fieldErrors: ApiFieldErrors;
  banner: string | null;
  isConflict: boolean;
  isRateLimited: boolean;
  retryAfterSeconds: number | undefined;
};

export type MappedLoginError = MappedAuthError & {
  isUnauthorized: boolean;
  isUnverified: boolean;
  isUnavailable: boolean;
};

function isSafeFieldKey(key: string): boolean {
  return key !== "__proto__" && key !== "constructor" && key !== "prototype";
}

export function formatWaitSeconds(seconds: number): string {
  const unit = seconds === 1 ? "second" : "seconds";
  return `${seconds} ${unit}`;
}

export function formatRateLimitMessage(seconds: number, action = "trying again"): string {
  if (seconds <= 0) {
    return `Too many requests. Please try again.`;
  }
  return `Too many requests. Please wait ${formatWaitSeconds(seconds)} before ${action}.`;
}

/**
 * Extracts the first validation message per top-level field from a ZodError.
 */
export function mapZodFieldErrors(error: z.ZodError): ApiFieldErrors {
  const fieldErrors: ApiFieldErrors = {};

  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key !== "string" || !isSafeFieldKey(key)) {
      continue;
    }
    if (!Object.hasOwn(fieldErrors, key)) {
      fieldErrors[key] = issue.message;
    }
  }

  return fieldErrors;
}

/**
 * Normalizes backend `ApiError` and unexpected failures into UI-safe state
 * without exposing raw internal error messages.
 * Any `400` field errors outside `knownFields` are surfaced in `banner` so
 * unknown-field rejections from strict serializers are never swallowed silently.
 */
export function mapAuthError(
  error: unknown,
  knownFields?: readonly string[],
): MappedAuthError {
  if (!(error instanceof ApiError)) {
    return {
      fieldErrors: {},
      banner: "Something went wrong. Please try again.",
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
    };
  }

  if (error.status === 429) {
    const seconds =
      typeof error.retryAfterSeconds === "number" &&
      Number.isFinite(error.retryAfterSeconds) &&
      error.retryAfterSeconds >= 0
        ? error.retryAfterSeconds
        : OTP_COOLDOWN_SECONDS;

    return {
      fieldErrors: {},
      banner: formatRateLimitMessage(seconds),
      isConflict: false,
      isRateLimited: true,
      retryAfterSeconds: seconds,
    };
  }

  if (error.status === 409) {
    return {
      fieldErrors: {},
      banner: error.message || "An account already exists for this email.",
      isConflict: true,
      isRateLimited: false,
      retryAfterSeconds: undefined,
    };
  }

  const allowedSet = knownFields ? new Set(knownFields) : null;
  const fieldErrors: ApiFieldErrors = {};
  const unmappedMessages: string[] = [];

  for (const [key, value] of Object.entries(error.fields)) {
    if (!isSafeFieldKey(key)) {
      continue;
    }
    if (allowedSet && !allowedSet.has(key)) {
      unmappedMessages.push(value);
    } else {
      fieldErrors[key] = value;
    }
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const isGenericValidationBanner =
    error.status === 400 && error.message === "Invalid request.";

  let banner: string | null =
    hasFieldErrors && isGenericValidationBanner ? null : error.message;

  if (unmappedMessages.length > 0) {
    banner = [banner, ...unmappedMessages].filter(Boolean).join(" ");
  }

  return {
    fieldErrors,
    banner,
    isConflict: false,
    isRateLimited: false,
    retryAfterSeconds: error.retryAfterSeconds,
  };
}

/**
 * Extends `mapAuthError` with login-specific status classification:
 * `401` invalid credentials, `403` unverified email, and `503` Google unavailable.
 */
export function mapLoginError(
  error: unknown,
  knownFields?: readonly string[],
): MappedLoginError {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return {
        fieldErrors: {},
        banner: error.message || "Invalid email or password.",
        isConflict: false,
        isRateLimited: false,
        retryAfterSeconds: undefined,
        isUnauthorized: true,
        isUnverified: false,
        isUnavailable: false,
      };
    }

    if (error.status === 403) {
      return {
        fieldErrors: {},
        banner: error.message || "Verify your email before logging in.",
        isConflict: false,
        isRateLimited: false,
        retryAfterSeconds: undefined,
        isUnauthorized: false,
        isUnverified: true,
        isUnavailable: false,
      };
    }

    if (error.status === 503) {
      return {
        fieldErrors: {},
        banner:
          error.message ||
          "Sign-in is temporarily unavailable. Please try again.",
        isConflict: false,
        isRateLimited: false,
        retryAfterSeconds: undefined,
        isUnauthorized: false,
        isUnverified: false,
        isUnavailable: true,
      };
    }
  }

  return {
    ...mapAuthError(error, knownFields),
    isUnauthorized: false,
    isUnverified: false,
    isUnavailable: false,
  };
}
