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

    expect(mapAuthError(error)).toEqual({
      fieldErrors: {
        otp: "The code is invalid, expired, or no longer usable.",
      },
      banner: null,
      isConflict: false,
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
      retryAfterSeconds: undefined,
    });
  });

  it("uses server Retry-After for 429 and falls back to 60s when header is missing", () => {
    const withHeader = new ApiError("Request was throttled.", {
      status: 429,
      retryAfterSeconds: 37,
    });
    expect(mapAuthError(withHeader)).toEqual({
      fieldErrors: {},
      banner: "Too many requests. Please wait 37 seconds before trying again.",
      isConflict: false,
      retryAfterSeconds: 37,
    });

    const withoutHeader = new ApiError("Request was throttled.", {
      status: 429,
    });
    expect(mapAuthError(withoutHeader)).toEqual({
      fieldErrors: {},
      banner: `Too many requests. Please wait ${OTP_COOLDOWN_SECONDS} seconds before trying again.`,
      isConflict: false,
      retryAfterSeconds: OTP_COOLDOWN_SECONDS,
    });
  });

  it("handles unknown non-ApiError values safely without leaking internals", () => {
    expect(mapAuthError(new Error("stack secret token"))).toEqual({
      fieldErrors: {},
      banner: "Something went wrong. Please try again.",
      isConflict: false,
      retryAfterSeconds: undefined,
    });
  });
});
