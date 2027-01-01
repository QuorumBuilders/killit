import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-client";

import type { TokenPair } from "../schemas";
import {
  type AuthSessionApi,
  LOGOUT_REVOCATION_UNCONFIRMED_NOTICE,
  SESSION_EXPIRED_NOTICE,
  createAuthSessionStore,
} from "../session-store";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeTokens(suffix: string): TokenPair {
  return {
    access: `access-${suffix}`,
    refresh: `refresh-${suffix}`,
  };
}

function makeApi(overrides: Partial<AuthSessionApi> = {}): AuthSessionApi {
  return {
    loginStudent: vi.fn(async () => ({
      success: true as const,
      message: "Logged in.",
      data: makeTokens("login"),
    })),
    googleLogin: vi.fn(async () => ({
      success: true as const,
      message: "Logged in.",
      data: makeTokens("google"),
    })),
    refreshTokens: vi.fn(async () => ({
      success: true as const,
      message: "Tokens refreshed.",
      data: makeTokens("rotated"),
    })),
    logoutSession: vi.fn(async () => ({
      success: true as const,
      message: "Logged out.",
      data: {},
    })),
    ...overrides,
  };
}

describe("createAuthSessionStore", () => {
  it("starts unauthenticated with no notice", () => {
    const store = createAuthSessionStore(makeApi());
    expect(store.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice: null,
    });
    expect(store.getAccessToken()).toBeNull();
  });

  it("authenticates on loginWithPassword, clears stale notice, and notifies subscribers", async () => {
    const api = makeApi();
    const store = createAuthSessionStore(api);
    const listener = vi.fn();
    store.subscribe(listener);

    store.setNotice("Previous notice");
    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    expect(api.loginStudent).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toEqual({
      status: "authenticated",
      lastNotice: null,
    });
    expect(store.getAccessToken()).toBe("access-login");
    expect(listener).toHaveBeenCalled();
  });

  it("authenticates on loginWithGoogle and stores both tokens atomically", async () => {
    const api = makeApi();
    const store = createAuthSessionStore(api);

    await store.loginWithGoogle({ id_token: "google-id-token-value" });

    expect(api.googleLogin).toHaveBeenCalledWith({
      id_token: "google-id-token-value",
    });
    expect(store.getSnapshot().status).toBe("authenticated");
    expect(store.getAccessToken()).toBe("access-google");
  });

  it("coalesces concurrent refreshSession calls behind a single-flight mutex and rotates both tokens", async () => {
    const refreshDeferred = createDeferred<{
      success: true;
      message: string;
      data: TokenPair;
    }>();
    const refreshTokens = vi.fn(() => refreshDeferred.promise);
    const api = makeApi({ refreshTokens });
    const store = createAuthSessionStore(api);

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    const p1 = store.refreshSession();
    const p2 = store.refreshSession();
    const p3 = store.refreshSession();

    expect(refreshTokens).toHaveBeenCalledTimes(1);
    expect(refreshTokens).toHaveBeenCalledWith({ refresh: "refresh-login" });

    refreshDeferred.resolve({
      success: true,
      message: "Tokens refreshed.",
      data: makeTokens("r1"),
    });

    const [t1, t2, t3] = await Promise.all([p1, p2, p3]);
    expect(t1).toEqual(makeTokens("r1"));
    expect(t2).toEqual(makeTokens("r1"));
    expect(t3).toEqual(makeTokens("r1"));
    expect(store.getAccessToken()).toBe("access-r1");

    // Next sequential refresh must use the rotated refresh token, not the old one.
    const nextRefresh = vi.fn(async () => ({
      success: true as const,
      message: "Tokens refreshed.",
      data: makeTokens("r2"),
    }));
    const store2 = createAuthSessionStore(
      makeApi({
        refreshTokens: vi
          .fn()
          .mockResolvedValueOnce({
            success: true,
            message: "Tokens refreshed.",
            data: makeTokens("r1"),
          })
          .mockImplementationOnce(nextRefresh),
      }),
    );
    await store2.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });
    await store2.refreshSession();
    await store2.refreshSession();
    expect(nextRefresh).toHaveBeenCalledWith({ refresh: "refresh-r1" });
  });

  it("does not resurrect a logged-out session if an in-flight refresh resolves after logout", async () => {
    const refreshDeferred = createDeferred<{
      success: true;
      message: string;
      data: TokenPair;
    }>();
    const api = makeApi({ refreshTokens: vi.fn(() => refreshDeferred.promise) });
    const store = createAuthSessionStore(api);

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    const pendingRefresh = store.refreshSession();
    const logoutResult = await store.logout();

    expect(logoutResult).toEqual({ remoteRevoked: true, notice: null });
    expect(store.getSnapshot().status).toBe("unauthenticated");
    expect(store.getAccessToken()).toBeNull();

    refreshDeferred.resolve({
      success: true,
      message: "Tokens refreshed.",
      data: makeTokens("stale"),
    });

    await expect(pendingRefresh).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
    expect(store.getSnapshot().status).toBe("unauthenticated");
    expect(store.getAccessToken()).toBeNull();
  });

  it("does not overwrite a newer login session when an older refresh resolves", async () => {
    const refreshDeferred = createDeferred<{
      success: true;
      message: string;
      data: TokenPair;
    }>();
    const loginStudent = vi
      .fn()
      .mockResolvedValueOnce({
        success: true,
        message: "Logged in.",
        data: makeTokens("user-a"),
      })
      .mockResolvedValueOnce({
        success: true,
        message: "Logged in.",
        data: makeTokens("user-b"),
      });

    const store = createAuthSessionStore(
      makeApi({
        loginStudent,
        refreshTokens: vi.fn(() => refreshDeferred.promise),
      }),
    );

    await store.loginWithPassword({
      email: "a@example.com",
      password: "Correct Horse 9!",
    });

    const staleRefresh = store.refreshSession();

    await store.loginWithPassword({
      email: "b@example.com",
      password: "Correct Horse 9!",
    });

    refreshDeferred.resolve({
      success: true,
      message: "Tokens refreshed.",
      data: makeTokens("user-a-stale"),
    });

    await expect(staleRefresh).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
    expect(store.getAccessToken()).toBe("access-user-b");
    expect(store.getSnapshot().status).toBe("authenticated");
  });

  it("clears the session and sets a safe notice when refresh returns 401 or 400", async () => {
    for (const status of [401, 400]) {
      const store = createAuthSessionStore(
        makeApi({
          refreshTokens: vi
            .fn()
            .mockRejectedValueOnce(new ApiError("Invalid or expired refresh token.", { status })),
        }),
      );

      await store.loginWithPassword({
        email: "student@example.com",
        password: "Correct Horse 9!",
      });

      await expect(store.refreshSession()).rejects.toMatchObject({ status });
      expect(store.getSnapshot()).toEqual({
        status: "unauthenticated",
        lastNotice: SESSION_EXPIRED_NOTICE,
      });
      expect(store.getAccessToken()).toBeNull();
    }
  });

  it("preserves the existing session when refresh fails transiently (429 / 500)", async () => {
    for (const status of [429, 500]) {
      const store = createAuthSessionStore(
        makeApi({
          refreshTokens: vi
            .fn()
            .mockRejectedValueOnce(new ApiError("Temporary failure.", { status })),
        }),
      );

      await store.loginWithPassword({
        email: "student@example.com",
        password: "Correct Horse 9!",
      });

      await expect(store.refreshSession()).rejects.toMatchObject({ status });
      expect(store.getSnapshot().status).toBe("authenticated");
      expect(store.getAccessToken()).toBe("access-login");
    }
  });

  it("clears local session immediately and returns a warning notice when remote logout fails", async () => {
    const logoutDeferred = createDeferred<{
      success: true;
      message: string;
      data: Record<string, never>;
    }>();
    const logoutSession = vi.fn(() => logoutDeferred.promise);
    const store = createAuthSessionStore(makeApi({ logoutSession }));

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    const logoutPromise = store.logout();

    // Local state clears immediately, before the network request settles.
    expect(store.getSnapshot().status).toBe("unauthenticated");
    expect(store.getAccessToken()).toBeNull();
    expect(logoutSession).toHaveBeenCalledWith({ refresh: "refresh-login" });

    logoutDeferred.reject(new ApiError("Cannot reach the server."));

    const result = await logoutPromise;
    expect(result).toEqual({
      remoteRevoked: false,
      notice: LOGOUT_REVOCATION_UNCONFIRMED_NOTICE,
    });
    expect(store.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice: LOGOUT_REVOCATION_UNCONFIRMED_NOTICE,
    });
  });

  it("does not overwrite a newer clean logout notice when an earlier logout fails late", async () => {
    const firstLogout = createDeferred<{
      success: true;
      message: string;
      data: Record<string, never>;
    }>();
    const logoutSession = vi
      .fn()
      .mockImplementationOnce(() => firstLogout.promise)
      .mockResolvedValueOnce({
        success: true,
        message: "Logged out.",
        data: {},
      });
    const loginStudent = vi
      .fn()
      .mockResolvedValueOnce({
        success: true,
        message: "Logged in.",
        data: makeTokens("user-a"),
      })
      .mockResolvedValueOnce({
        success: true,
        message: "Logged in.",
        data: makeTokens("user-b"),
      });

    const store = createAuthSessionStore(makeApi({ loginStudent, logoutSession }));

    await store.loginWithPassword({
      email: "a@example.com",
      password: "Correct Horse 9!",
    });
    const pendingFirstLogout = store.logout();

    await store.loginWithPassword({
      email: "b@example.com",
      password: "Correct Horse 9!",
    });
    await store.logout();

    expect(store.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice: null,
    });

    firstLogout.reject(new ApiError("Network failure."));
    await pendingFirstLogout;

    expect(store.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice: null,
    });
  });

  it("authorizedRequest shares one refresh across concurrent 401s and retries once", async () => {
    const refreshTokens = vi.fn(async () => ({
      success: true as const,
      message: "Tokens refreshed.",
      data: makeTokens("r1"),
    }));
    const store = createAuthSessionStore(makeApi({ refreshTokens }));

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    const run = (label: string) =>
      store.authorizedRequest(async (accessToken) => {
        if (accessToken === "access-login") {
          throw new ApiError("Token expired.", { status: 401 });
        }
        return `${label}:${accessToken}`;
      });

    const results = await Promise.all([run("a"), run("b")]);
    expect(results).toEqual(["a:access-r1", "b:access-r1"]);
    expect(refreshTokens).toHaveBeenCalledTimes(1);
  });

  it("authorizedRequest does not replay user A's 401 request with user B's access token", async () => {
    const firstRequest = createDeferred<never>();
    const loginStudent = vi
      .fn()
      .mockResolvedValueOnce({
        success: true,
        message: "Logged in.",
        data: makeTokens("user-a"),
      })
      .mockResolvedValueOnce({
        success: true,
        message: "Logged in.",
        data: makeTokens("user-b"),
      });
    const store = createAuthSessionStore(makeApi({ loginStudent }));

    await store.loginWithPassword({
      email: "a@example.com",
      password: "Correct Horse 9!",
    });

    const executor = vi.fn(async (accessToken: string) => {
      if (accessToken === "access-user-a") {
        return firstRequest.promise;
      }
      return `replayed-with:${accessToken}`;
    });

    const inFlight = store.authorizedRequest(executor);

    await store.logout();
    await store.loginWithPassword({
      email: "b@example.com",
      password: "Correct Horse 9!",
    });

    firstRequest.reject(new ApiError("Expired.", { status: 401 }));

    await expect(inFlight).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
    expect(executor).toHaveBeenCalledTimes(1);
    expect(executor).toHaveBeenCalledWith("access-user-a");
  });

  it("authorizedRequest does not loop if the retried request also returns 401", async () => {
    const refreshTokens = vi.fn(async () => ({
      success: true as const,
      message: "Tokens refreshed.",
      data: makeTokens("r1"),
    }));
    const store = createAuthSessionStore(makeApi({ refreshTokens }));

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    const executor = vi.fn(async () => {
      throw new ApiError("Unauthorized.", { status: 401 });
    });

    await expect(store.authorizedRequest(executor)).rejects.toMatchObject({
      status: 401,
    });
    expect(refreshTokens).toHaveBeenCalledTimes(1);
    expect(executor).toHaveBeenCalledTimes(2);
  });

  it("clearSession revokes local tokens, bumps epoch against in-flight refresh, and sets notice without calling logout", async () => {
    const refreshDeferred = createDeferred<{
      success: true;
      message: string;
      data: TokenPair;
    }>();
    const logoutSession = vi.fn(async () => ({
      success: true as const,
      message: "Logged out.",
      data: {} as Record<string, never>,
    }));
    const store = createAuthSessionStore(
      makeApi({
        refreshTokens: vi.fn(() => refreshDeferred.promise),
        logoutSession,
      }),
    );

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    const pendingRefresh = store.refreshSession();
    store.clearSession(
      "Password changed. Sign in with your new password to continue.",
    );

    expect(store.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice:
        "Password changed. Sign in with your new password to continue.",
    });
    expect(store.getAccessToken()).toBeNull();
    expect(logoutSession).not.toHaveBeenCalled();

    refreshDeferred.resolve({
      success: true,
      message: "Tokens refreshed.",
      data: makeTokens("late-refresh"),
    });

    await expect(pendingRefresh).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
    expect(store.getSnapshot().status).toBe("unauthenticated");
    expect(store.getAccessToken()).toBeNull();
  });

  it("authorizedRequestThenClear clears session on success when epoch matches, including after a token refresh", async () => {
    const refreshTokens = vi.fn(async () => ({
      success: true as const,
      message: "Tokens refreshed.",
      data: makeTokens("rotated"),
    }));
    const store = createAuthSessionStore(makeApi({ refreshTokens }));

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    let attempts = 0;
    await store.authorizedRequestThenClear(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new ApiError("Expired.", { status: 401 });
      }
      return "ok";
    }, "Password changed. Sign in with your new password to continue.");

    expect(refreshTokens).toHaveBeenCalledTimes(1);
    expect(attempts).toBe(2);
    expect(store.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice: "Password changed. Sign in with your new password to continue.",
    });
    expect(store.getAccessToken()).toBeNull();
  });

  it("authorizedRequestThenClear does not clear a newer user session or overwrite a failed-logout warning", async () => {
    const userARequest = createDeferred<string>();
    const loginStudent = vi
      .fn()
      .mockResolvedValueOnce({
        success: true as const,
        message: "Logged in.",
        data: makeTokens("user-a"),
      })
      .mockResolvedValueOnce({
        success: true as const,
        message: "Logged in.",
        data: makeTokens("user-b"),
      });
    const store = createAuthSessionStore(makeApi({ loginStudent }));

    await store.loginWithPassword({
      email: "a@example.com",
      password: "Correct Horse 9!",
    });

    const pendingChange = store.authorizedRequestThenClear(
      () => userARequest.promise,
      "Password changed.",
    );

    await store.logout();
    await store.loginWithPassword({
      email: "b@example.com",
      password: "Correct Horse 9!",
    });

    userARequest.resolve("ok");
    await pendingChange;

    expect(store.getSnapshot()).toEqual({
      status: "authenticated",
      lastNotice: null,
    });
    expect(store.getAccessToken()).toBe("access-user-b");

    const userBRequest = createDeferred<string>();
    const logoutSession = vi.fn(async () => {
      throw new ApiError("Server unavailable.", { status: 503 });
    });
    const store2 = createAuthSessionStore(makeApi({ logoutSession }));
    await store2.loginWithPassword({
      email: "b@example.com",
      password: "Correct Horse 9!",
    });

    const lateChange = store2.authorizedRequestThenClear(
      () => userBRequest.promise,
      "Password changed.",
    );
    await store2.logout();
    userBRequest.resolve("ok");
    await lateChange;

    expect(store2.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice: LOGOUT_REVOCATION_UNCONFIRMED_NOTICE,
    });
  });

  it("clearSession while authorizedRequest is in flight prevents refresh and replay on 401", async () => {
    const inFlightReq = createDeferred<string>();
    const refreshTokens = vi.fn(async () => ({
      success: true as const,
      message: "Tokens refreshed.",
      data: makeTokens("should-not-run"),
    }));
    const store = createAuthSessionStore(makeApi({ refreshTokens }));

    await store.loginWithPassword({
      email: "student@example.com",
      password: "Correct Horse 9!",
    });

    const promise = store.authorizedRequest(() => inFlightReq.promise);
    store.clearSession("Signed out.");
    inFlightReq.reject(new ApiError("Expired.", { status: 401 }));

    await expect(promise).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    });
    expect(refreshTokens).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toEqual({
      status: "unauthenticated",
      lastNotice: "Signed out.",
    });
    expect(store.getAccessToken()).toBeNull();
  });
});
