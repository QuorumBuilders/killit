import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api-client";

import { mapAuthError, mapZodFieldErrors } from "../errors";
import { OTP_COOLDOWN_SECONDS, registrationRequestSchema } from "../schemas";

describe("auth error mapping", () => {
  it("maps Zod issues to the first error per field", () => {
    const result = registrationRequestSchema.safeParse({
      email: "bad",
      password: "short",
      password_confirmation: "different",
      first_name: "a".repeat(151),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const mapped = mapZodFieldErrors(result.error);
      expect(mapped.email).toBe("Enter a valid email address.");
      expect(mapped.password).toBe("Password must be at least 8 characters.");
      expect(mapped.first_name).toBe("Must be at most 150 characters.");
    }
  });

  it("maps 400 ApiError field errors and omits the generic 'Invalid request.' banner", () => {
    const error = new ApiError("Invalid request.", {
      status: 400,
      fields: {
        otp: "The code is invalid, expired, or no longer usable.",
      },
    });

    expect(mapAuthError(error, ["email", "otp"])).toEqual({
      fieldErrors: {
        otp: "The code is invalid, expired, or no longer usable.",
      },
      banner: null,
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
    });
  });

  it("surfaces unmapped 400 field errors in banner so strict serializer errors are never swallowed", () => {
    const error = new ApiError("Invalid request.", {
      status: 400,
      fields: {
        role: "This field is not allowed.",
      },
    });

    expect(mapAuthError(error, ["email", "password"])).toEqual({
      fieldErrors: {},
      banner: "Invalid request. This field is not allowed.",
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
    });
  });

  it("keeps the banner on 400 ApiError when no field errors exist or message is specific", () => {
    const noFields = new ApiError("Invalid request.", {
      status: 400,
    });
    expect(mapAuthError(noFields).banner).toBe("Invalid request.");

    const specific = new ApiError("Verification is currently unavailable.", {
      status: 400,
      fields: { email: "Check your email." },
    });
    expect(mapAuthError(specific).banner).toBe(
      "Verification is currently unavailable.",
    );
  });

  it("flags 409 duplicate email conflicts cleanly", () => {
    const error = new ApiError("An account already exists for this email.", {
      status: 409,
    });

    expect(mapAuthError(error)).toEqual({
      fieldErrors: {},
      banner: "An account already exists for this email.",
      isConflict: true,
      isRateLimited: false,
      retryAfterSeconds: undefined,
    });
  });

  it("uses server Retry-After (including 0) for 429 and falls back to 60s when header is missing", () => {
    const withHeader = new ApiError("Request was throttled.", {
      status: 429,
      retryAfterSeconds: 37,
    });
    expect(mapAuthError(withHeader)).toEqual({
      fieldErrors: {},
      banner: "Too many requests. Please wait 37 seconds before trying again.",
      isConflict: false,
      isRateLimited: true,
      retryAfterSeconds: 37,
    });

    const withZero = new ApiError("Request was throttled.", {
      status: 429,
      retryAfterSeconds: 0,
    });
    expect(mapAuthError(withZero)).toEqual({
      fieldErrors: {},
      banner: "Too many requests. Please try again.",
      isConflict: false,
      isRateLimited: true,
      retryAfterSeconds: 0,
    });

    const withoutHeader = new ApiError("Request was throttled.", {
      status: 429,
    });
    expect(mapAuthError(withoutHeader)).toEqual({
      fieldErrors: {},
      banner: `Too many requests. Please wait ${OTP_COOLDOWN_SECONDS} seconds before trying again.`,
      isConflict: false,
      isRateLimited: true,
      retryAfterSeconds: OTP_COOLDOWN_SECONDS,
    });
  });

  it("handles unknown non-ApiError values safely without leaking internals", () => {
    expect(mapAuthError(new Error("stack secret token"))).toEqual({
      fieldErrors: {},
      banner: "Something went wrong. Please try again.",
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
    });
  });
});
