import type { z } from "zod";

import { ApiError, type ApiFieldErrors } from "@/lib/api-client";

import { OTP_COOLDOWN_SECONDS } from "./schemas";

export type MappedAuthError = {
  fieldErrors: ApiFieldErrors;
  banner: string | null;
  isConflict: boolean;
  retryAfterSeconds: number | undefined;
};

/**
 * Extracts the first validation message per top-level field from a ZodError.
 */
export function mapZodFieldErrors(error: z.ZodError): ApiFieldErrors {
  const fieldErrors: ApiFieldErrors = {};

  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key !== "string" || key === "__proto__" || key === "constructor" || key === "prototype") {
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
 */
export function mapAuthError(error: unknown): MappedAuthError {
  if (!(error instanceof ApiError)) {
    return {
      fieldErrors: {},
      banner: "Something went wrong. Please try again.",
      isConflict: false,
      retryAfterSeconds: undefined,
    };
  }

  if (error.status === 429) {
    const seconds =
      typeof error.retryAfterSeconds === "number" && error.retryAfterSeconds > 0
        ? error.retryAfterSeconds
        : OTP_COOLDOWN_SECONDS;
    const unit = seconds === 1 ? "second" : "seconds";

    return {
      fieldErrors: {},
      banner: `Too many requests. Please wait ${seconds} ${unit} before trying again.`,
      isConflict: false,
      retryAfterSeconds: seconds,
    };
  }

  if (error.status === 409) {
    return {
      fieldErrors: {},
      banner: error.message || "An account already exists for this email.",
      isConflict: true,
      retryAfterSeconds: undefined,
    };
  }

  const fieldErrors: ApiFieldErrors = {};
  for (const [key, value] of Object.entries(error.fields)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      continue;
    }
    fieldErrors[key] = value;
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const isGenericValidationBanner =
    error.status === 400 && error.message === "Invalid request.";

  return {
    fieldErrors,
    banner: hasFieldErrors && isGenericValidationBanner ? null : error.message,
    isConflict: false,
    retryAfterSeconds: error.retryAfterSeconds,
  };
}

