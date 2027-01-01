import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api-client";

import { mapLoginError } from "../errors";
import { getSafeRedirectPath } from "../redirects";

describe("getSafeRedirectPath", () => {
  it("allows relative internal application paths including query strings and hashes", () => {
    expect(getSafeRedirectPath("/")).toBe("/");
    expect(getSafeRedirectPath("/profile")).toBe("/profile");
    expect(getSafeRedirectPath("/settings?tab=security#password")).toBe(
      "/settings?tab=security#password",
    );
  });

  it("rejects absolute URLs, protocol-relative URLs, backslashes, encoded separators, and control characters", () => {
    expect(getSafeRedirectPath("https://evil.example/phish")).toBe("/");
    expect(getSafeRedirectPath("http://evil.example")).toBe("/");
    expect(getSafeRedirectPath("//evil.example/phish")).toBe("/");
    expect(getSafeRedirectPath("/\\evil.example")).toBe("/");
    expect(getSafeRedirectPath("/%2Fevil.example")).toBe("/");
    expect(getSafeRedirectPath("/%5Cevil.example")).toBe("/");
    expect(getSafeRedirectPath("javascript:alert(1)")).toBe("/");
    expect(getSafeRedirectPath("/profile\nLocation: https://evil.example")).toBe(
      "/",
    );
    expect(getSafeRedirectPath("")).toBe("/");
    expect(getSafeRedirectPath(null)).toBe("/");
    expect(getSafeRedirectPath(undefined)).toBe("/");
  });

  it("prevents redirect loops back to auth entry routes including trailing slash and dot-segment forms", () => {
    expect(getSafeRedirectPath("/login")).toBe("/");
    expect(getSafeRedirectPath("/login/")).toBe("/");
    expect(getSafeRedirectPath("/./login")).toBe("/");
    expect(getSafeRedirectPath("/a/../login")).toBe("/");
    expect(getSafeRedirectPath("/%6cogin")).toBe("/");
    expect(getSafeRedirectPath("/login?next=/")).toBe("/");
    expect(getSafeRedirectPath("/register/")).toBe("/");
    expect(getSafeRedirectPath("/verify-email/?email=a%40b.com")).toBe("/");
    expect(getSafeRedirectPath("/forgot-password")).toBe("/");
    expect(getSafeRedirectPath("/forgot-password/")).toBe("/");
    expect(getSafeRedirectPath("/reset-password?email=a%40b.com&sent=1")).toBe("/");
    expect(getSafeRedirectPath("/login", "/home")).toBe("/home");
    expect(getSafeRedirectPath("/login", "/home")).toBe("/home");
  });
});

describe("mapLoginError", () => {
  it("classifies 401 invalid credentials cleanly", () => {
    const error = new ApiError("Invalid email or password.", { status: 401 });
    expect(mapLoginError(error, ["email", "password"])).toEqual({
      fieldErrors: {},
      banner: "Invalid email or password.",
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
      isUnauthorized: true,
      isUnverified: false,
      isUnavailable: false,
    });
  });

  it("classifies 403 unverified email so the UI can offer verification navigation", () => {
    const error = new ApiError("Verify your email before logging in.", {
      status: 403,
    });
    expect(mapLoginError(error, ["email", "password"])).toEqual({
      fieldErrors: {},
      banner: "Verify your email before logging in.",
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
      isUnauthorized: false,
      isUnverified: true,
      isUnavailable: false,
    });
  });

  it("classifies 503 Google unavailability cleanly", () => {
    const error = new ApiError("Google sign-in is currently unavailable.", {
      status: 503,
    });
    expect(mapLoginError(error)).toEqual({
      fieldErrors: {},
      banner: "Google sign-in is currently unavailable.",
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
      isUnauthorized: false,
      isUnverified: false,
      isUnavailable: true,
    });
  });

  it("preserves 409 conflict and 429 Retry-After behavior including zero", () => {
    const conflict = new ApiError(
      "This Google identity cannot be used with an existing account.",
      { status: 409 },
    );
    expect(mapLoginError(conflict)).toMatchObject({
      isConflict: true,
      isUnauthorized: false,
      isUnverified: false,
      isUnavailable: false,
    });

    const throttled = new ApiError("Request was throttled.", {
      status: 429,
      retryAfterSeconds: 18,
    });
    expect(mapLoginError(throttled)).toMatchObject({
      isRateLimited: true,
      retryAfterSeconds: 18,
      isUnauthorized: false,
      isUnverified: false,
      isUnavailable: false,
    });

    const throttledZero = new ApiError("Request was throttled.", {
      status: 429,
      retryAfterSeconds: 0,
    });
    expect(mapLoginError(throttledZero)).toMatchObject({
      isRateLimited: true,
      retryAfterSeconds: 0,
      banner: "Too many requests. Please try again.",
    });
  });
});
