import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-client";

import {
  changePassword,
  confirmPasswordReset,
  getProfile,
  requestPasswordReset,
  updateProfile,
} from "../api";
import { mapAuthError } from "../errors";

const SAMPLE_PROFILE_ID = "550e8400-e29b-41d4-a716-446655440000";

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

describe("password reset, password change, and profile API methods", () => {
  it("posts normalized email to /auth/password-reset/request/ and rejects unexpected payload data", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "If the account can reset its password, a code will be sent.",
          data: {},
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "If the account can reset its password, a code will be sent.",
          data: { otp: "123456" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await requestPasswordReset({
      email: "  USER@Example.COM ",
    });

    expect(response.message).toBe(
      "If the account can reset its password, a code will be sent.",
    );
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/auth/password-reset/request/");
    expect(init?.method).toBe("POST");
    expect(init?.cache).toBe("no-store");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "user@example.com",
    });

    await expect(
      requestPasswordReset({ email: "user@example.com" }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });
  });

  it("posts 6-digit string OTP and un-trimmed passwords to /auth/password-reset/confirm/", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: "Password reset. Log in again to continue.",
        data: {},
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await confirmPasswordReset({
      email: "  USER@Example.COM ",
      otp: "007123",
      new_password: "  New Password 9!  ",
      password_confirmation: "  New Password 9!  ",
    });

    expect(response.message).toBe("Password reset. Log in again to continue.");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/auth/password-reset/confirm/");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      email: "user@example.com",
      otp: "007123",
      new_password: "  New Password 9!  ",
      password_confirmation: "  New Password 9!  ",
    });
  });

  it("posts password change with Bearer access token and rejects unexpected payload data", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Password changed. Log in again to continue.",
          data: {},
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Password changed.",
          data: { access: "should-not-exist" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await changePassword(
      {
        current_password: "  old pw  ",
        new_password: "  New Password 9!  ",
        password_confirmation: "  New Password 9!  ",
      },
      "access-token-123",
    );

    expect(response.message).toBe("Password changed. Log in again to continue.");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/auth/password/change/");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer access-token-123",
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      current_password: "  old pw  ",
      new_password: "  New Password 9!  ",
      password_confirmation: "  New Password 9!  ",
    });

    await expect(
      changePassword(
        {
          current_password: "old pw",
          new_password: "New Password 9!",
          password_confirmation: "New Password 9!",
        },
        "access-token-123",
      ),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });
  });

  it("retrieves and patches name-only profile fields with Bearer access token and validates response strictly", async () => {
    const profile = {
      id: SAMPLE_PROFILE_ID,
      email: "student@example.com",
      first_name: "Ada",
      last_name: "Okoye",
      role: "student",
      is_email_verified: true,
    };

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Profile retrieved.",
          data: profile,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Profile updated.",
          data: { ...profile, first_name: "Amara" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Profile retrieved.",
          data: { ...profile, is_staff: false },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const retrieved = await getProfile("access-token-123");
    expect(retrieved.data).toEqual(profile);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/auth/me/");
    expect(fetchMock.mock.calls[0][1]?.method).toBe("GET");
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("Authorization")).toBe(
      "Bearer access-token-123",
    );

    const updated = await updateProfile(
      { first_name: "  Amara  " },
      "access-token-123",
    );
    expect(updated.data).toEqual({ ...profile, first_name: "Amara" });
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/auth/me/");
    expect(fetchMock.mock.calls[1][1]?.method).toBe("PATCH");
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Authorization")).toBe(
      "Bearer access-token-123",
    );
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
      first_name: "Amara",
    });

    await expect(getProfile("access-token-123")).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });
  });

  it("maps password reset, password change, and protected-field profile patch errors cleanly", async () => {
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
            message: "Request was throttled.",
            errors: {},
          },
          { status: 429, headers: { "Retry-After": "30" } },
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            message: "Invalid request.",
            errors: {
              current_password: ["Incorrect current password."],
            },
          },
          { status: 400 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    try {
      await confirmPasswordReset({
        email: "student@example.com",
        otp: "000000",
        new_password: "New Password 9!",
        password_confirmation: "New Password 9!",
      });
      expect.unreachable("Expected 400 ApiError");
    } catch (error) {
      expect(
        mapAuthError(error, [
          "email",
          "otp",
          "new_password",
          "password_confirmation",
        ]),
      ).toEqual({
        fieldErrors: {
          otp: "The code is invalid, expired, or no longer usable.",
        },
        banner: null,
        isConflict: false,
        isRateLimited: false,
        retryAfterSeconds: undefined,
      });
    }

    try {
      await requestPasswordReset({ email: "student@example.com" });
      expect.unreachable("Expected 429 ApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(mapAuthError(error, ["email"])).toEqual({
        fieldErrors: {},
        banner: "Too many requests. Please wait 30 seconds before trying again.",
        isConflict: false,
        isRateLimited: true,
        retryAfterSeconds: 30,
      });
    }

    try {
      await changePassword(
        {
          current_password: "wrong",
          new_password: "New Password 9!",
          password_confirmation: "New Password 9!",
        },
        "access-token-123",
      );
      expect.unreachable("Expected 400 ApiError");
    } catch (error) {
      expect(
        mapAuthError(error, [
          "current_password",
          "new_password",
          "password_confirmation",
        ]),
      ).toEqual({
        fieldErrors: {
          current_password: "Incorrect current password.",
        },
        banner: null,
        isConflict: false,
        isRateLimited: false,
        retryAfterSeconds: undefined,
      });
    }

    const protectedFieldError = new ApiError("Invalid request.", {
      status: 400,
      fields: {
        role: "This field is not allowed.",
      },
    });
    expect(
      mapAuthError(protectedFieldError, ["first_name", "last_name"]),
    ).toEqual({
      fieldErrors: {},
      banner: "Invalid request. This field is not allowed.",
      isConflict: false,
      isRateLimited: false,
      retryAfterSeconds: undefined,
    });
  });

  it("rejects client-side attempts to send protected fields via updateProfile", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      updateProfile(
        {
          first_name: "Amara",
          // Simulate runtime caller passing disallowed fields.
          role: "administrator",
        } as never,
        "access-token-123",
      ),
    ).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects unexpected non-empty data on confirmPasswordReset and handles Retry-After: 0", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          message: "Password reset.",
          data: { access: "should-not-exist" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            success: false,
            message: "Request was throttled.",
            errors: {},
          },
          { status: 429, headers: { "Retry-After": "0" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      confirmPasswordReset({
        email: "student@example.com",
        otp: "007123",
        new_password: "New Password 9!",
        password_confirmation: "New Password 9!",
      }),
    ).rejects.toMatchObject({
      name: "ApiError",
      message: "The server returned an unexpected response format.",
    });

    try {
      await changePassword(
        {
          current_password: "old",
          new_password: "New Password 9!",
          password_confirmation: "New Password 9!",
        },
        "access-token-123",
      );
      expect.unreachable("Expected 429 ApiError");
    } catch (error) {
      expect(mapAuthError(error)).toEqual({
        fieldErrors: {},
        banner: "Too many requests. Please try again.",
        isConflict: false,
        isRateLimited: true,
        retryAfterSeconds: 0,
      });
    }
  });
});

