import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-client";

import {
  googleLogin,
  loginStudent,
  logoutSession,
  refreshTokens,
  registerStudent,
  resendVerification,
  verifyEmail,
} from "../api";

function jsonResponse(
  body: unknown,
  init?: { status?: number; headers?: Record<string, string> },
): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("auth API client methods", () => {
  it("posts normalized registration data to /auth/register/ and rejects token leakage", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse(
        {
          success: true,
          message: "Verify your email to finish registration.",
          data: { verification_required: true },
        },
        { status: 201 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await registerStudent({
      email: "  STUDENT@Example.COM ",
      password: "  Correct Horse 9! ",
      password_confirmation: "  Correct Horse 9! ",
      first_name: " Ada ",
      last_name: " Lovelace ",
    });

    expect(response).toEqual({
      success: true,
      message: "Verify your email to finish registration.",
      data: { verification_required: true },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/auth/register/");
    expect(init?.method).toBe("POST");
    expect(init?.cache).toBe("no-store");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "student@example.com",
      password: "  Correct Horse 9! ",
      password_confirmation: "  Correct Horse 9! ",
      first_name: "Ada",
      last_name: "Lovelace",
    });

    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          success: true,
          message: "Verify your email.",
          data: { verification_required: true, access: "unexpected" },
        },
        { status: 201 },
      ),
    );

    await expect(
      registerStudent({
        email: "student@example.com",
        password: "Correct Horse 9!",
        password_confirmation: "Correct Horse 9!",
      }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });
  });

  it("rejects unexpected token payloads on verify-email and resend-verification", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Email verified.",
          data: { access: "should-not-exist" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "If verification is pending, a code will be sent.",
          data: { otp: "123456" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      verifyEmail({ email: "student@example.com", otp: "035042" }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });

    await expect(
      resendVerification({ email: "student@example.com" }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });
  });

  it("posts 6-digit string OTP preserving leading zeros to /auth/verify-email/", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: "Email verified. Log in to continue.",
        data: {},
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await verifyEmail({
      email: " STUDENT@Example.COM ",
      otp: "035042",
    });

    expect(response.message).toBe("Email verified. Log in to continue.");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/auth/verify-email/");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "student@example.com",
      otp: "035042",
    });
  });

  it("posts normalized email to /auth/resend-verification/ and returns neutral response", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: "If verification is pending, a code will be sent.",
        data: {},
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await resendVerification({ email: " USER@Example.COM " });
    expect(response.message).toBe(
      "If verification is pending, a code will be sent.",
    );
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/auth/resend-verification/");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "user@example.com",
    });
  });

  it("posts login, google, refresh, and logout payloads strictly and rejects partial token pairs", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Logged in.",
          data: { access: "access-1", refresh: "refresh-1" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Logged in.",
          data: { access: "access-g", refresh: "refresh-g" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Tokens refreshed.",
          data: { access: "access-2" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Logged out.",
          data: {},
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const loginRes = await loginStudent({
      email: " STUDENT@Example.COM ",
      password: "  pw  ",
    });
    expect(loginRes.data).toEqual({ access: "access-1", refresh: "refresh-1" });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/auth/login/");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      email: "student@example.com",
      password: "  pw  ",
    });

    const googleRes = await googleLogin({ id_token: "google-id-token" });
    expect(googleRes.data).toEqual({ access: "access-g", refresh: "refresh-g" });
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/auth/google/");
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
      id_token: "google-id-token",
    });

    await expect(
      refreshTokens({ refresh: "refresh-1" }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });
    expect(fetchMock.mock.calls[2][0]).toBe("/api/v1/auth/token/refresh/");

    const logoutRes = await logoutSession({ refresh: "refresh-1" });
    expect(logoutRes.message).toBe("Logged out.");
    expect(fetchMock.mock.calls[3][0]).toBe("/api/v1/auth/logout/");
    expect(JSON.parse(String(fetchMock.mock.calls[3][1]?.body))).toEqual({
      refresh: "refresh-1",
    });
  });

  it("surfaces 400 field errors, 401/403 login errors, 409 conflicts, 503 unavailability, and 429 Retry-After headers", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            message: "Invalid request.",
            errors: {
              otp: ["The code is invalid, expired, or no longer usable."],
            },
          },
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            message: "An account already exists for this email.",
            errors: {},
          },
          { status: 409 },
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            message: "Request was throttled.",
            errors: {},
          },
          { status: 429, headers: { "Retry-After": "42" } },
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            message: "Verify your email before logging in.",
            errors: {},
          },
          { status: 403 },
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            message: "Google sign-in is currently unavailable.",
            errors: {},
          },
          { status: 503 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      verifyEmail({ email: "student@example.com", otp: "000000" }),
    ).rejects.toMatchObject({
      status: 400,
      fields: {
        otp: "The code is invalid, expired, or no longer usable.",
      },
    });

    await expect(
      registerStudent({
        email: "student@example.com",
        password: "Correct Horse 9!",
        password_confirmation: "Correct Horse 9!",
      }),
    ).rejects.toMatchObject({
      status: 409,
      message: "An account already exists for this email.",
    });

    try {
      await resendVerification({ email: "student@example.com" });
      expect.unreachable("Expected 429 ApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).status).toBe(429);
      expect((error as ApiError).retryAfterSeconds).toBe(42);
    }

    await expect(
      loginStudent({
        email: "student@example.com",
        password: "Correct Horse 9!",
      }),
    ).rejects.toMatchObject({
      status: 403,
      message: "Verify your email before logging in.",
    });

    await expect(
      googleLogin({ id_token: "google-id-token" }),
    ).rejects.toMatchObject({
      status: 503,
      message: "Google sign-in is currently unavailable.",
    });
  });
});
