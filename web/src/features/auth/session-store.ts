import { ApiError, type ApiSuccessResponse } from "@/lib/api-client";

import {
  googleLogin as defaultGoogleLogin,
  loginStudent as defaultLoginStudent,
  logoutSession as defaultLogoutSession,
  refreshTokens as defaultRefreshTokens,
} from "./api";
import {
  type GoogleRequest,
  type LoginRequest,
  type RefreshRequest,
  type TokenPair,
  tokenPairSchema,
} from "./schemas";

/**
 * Browser Token Storage Trade-off:
 * Access and refresh tokens are kept in React memory only (never in
 * `localStorage`, `sessionStorage`, or non-HttpOnly cookies). This avoids
 * XSS persistence of long-lived refresh tokens and avoids CSRF exposure
 * until a backend HttpOnly cookie / BFF session decision is finalized.
 *
 * Trade-off: a hard page refresh or opening a new tab clears the in-memory
 * session and prompts the student to sign in again. Client-side navigation
 * preserves the active session. Passwords, OTPs, and ID tokens are never
 * stored or logged.
 */

export type AuthStatus = "unauthenticated" | "authenticated";

export type AuthSnapshot = {
  status: AuthStatus;
  lastNotice: string | null;
};

export type LogoutResult = {
  remoteRevoked: boolean;
  notice: string | null;
};

export type AuthSessionApi = {
  loginStudent: (input: LoginRequest) => Promise<ApiSuccessResponse<TokenPair>>;
  googleLogin: (input: GoogleRequest) => Promise<ApiSuccessResponse<TokenPair>>;
  refreshTokens: (input: RefreshRequest) => Promise<ApiSuccessResponse<TokenPair>>;
  logoutSession: (
    input: RefreshRequest,
  ) => Promise<ApiSuccessResponse<Record<string, never>>>;
};

export const SESSION_EXPIRED_NOTICE =
  "Your session has expired. Please sign in again.";

export const LOGOUT_REVOCATION_UNCONFIRMED_NOTICE =
  "You were signed out on this device, but we could not confirm sign-out with the server. Avoid using a shared browser without closing it.";

const DEFAULT_API: AuthSessionApi = {
  loginStudent: defaultLoginStudent,
  googleLogin: defaultGoogleLogin,
  refreshTokens: defaultRefreshTokens,
  logoutSession: defaultLogoutSession,
};

function isAuthoritativeRefreshRejection(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 400 || error.status === 401);
}

export function createAuthSessionStore(api: AuthSessionApi = DEFAULT_API) {
  let tokens: TokenPair | null = null;
  let lastNotice: string | null = null;
  let epoch = 0;
  let inFlightRefresh: Promise<TokenPair> | null = null;
  let snapshot: AuthSnapshot = { status: "unauthenticated", lastNotice: null };

  const listeners = new Set<() => void>();

  function emit() {
    snapshot = {
      status: tokens ? "authenticated" : "unauthenticated",
      lastNotice,
    };
    for (const listener of listeners) {
      listener();
    }
  }

  function applyTokens(next: TokenPair, options?: { clearNotice?: boolean }) {
    const parsed = tokenPairSchema.safeParse(next);
    if (!parsed.success) {
      throw new ApiError("The server returned an unexpected response format.");
    }
    tokens = {
      access: parsed.data.access,
      refresh: parsed.data.refresh,
    };
    if (options?.clearNotice !== false) {
      lastNotice = null;
    }
    emit();
  }

  function clearSession(notice: string | null = null) {
    epoch += 1;
    tokens = null;
    inFlightRefresh = null;
    lastNotice = notice;
    emit();
  }

  function setSession(next: TokenPair) {
    epoch += 1;
    inFlightRefresh = null;
    applyTokens(next, { clearNotice: true });
  }

  async function loginWithPassword(input: LoginRequest): Promise<void> {
    const response = await api.loginStudent(input);
    setSession(response.data);
  }

  async function loginWithGoogle(input: GoogleRequest): Promise<void> {
    const response = await api.googleLogin(input);
    setSession(response.data);
  }

  function refreshSession(): Promise<TokenPair> {
    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    const currentRefresh = tokens?.refresh;
    if (!currentRefresh) {
      return Promise.reject(
        new ApiError(SESSION_EXPIRED_NOTICE, { status: 401 }),
      );
    }

    const capturedEpoch = epoch;
    const promise = api
      .refreshTokens({ refresh: currentRefresh })
      .then((response) => {
        if (capturedEpoch !== epoch) {
          throw new ApiError(SESSION_EXPIRED_NOTICE, { status: 401 });
        }
        applyTokens(response.data, { clearNotice: false });
        return {
          access: response.data.access,
          refresh: response.data.refresh,
        };
      })
      .catch((error: unknown) => {
        if (capturedEpoch === epoch && isAuthoritativeRefreshRejection(error)) {
          clearSession(SESSION_EXPIRED_NOTICE);
        }
        throw error;
      })
      .finally(() => {
        if (inFlightRefresh === promise) {
          inFlightRefresh = null;
        }
      });

    inFlightRefresh = promise;
    return promise;
  }

  async function logout(): Promise<LogoutResult> {
    const refreshToRevoke = tokens?.refresh ?? null;
    clearSession(null);
    const capturedEpoch = epoch;

    if (!refreshToRevoke) {
      return { remoteRevoked: true, notice: null };
    }

    try {
      await api.logoutSession({ refresh: refreshToRevoke });
      return { remoteRevoked: true, notice: null };
    } catch {
      // Only attach the warning if no subsequent login, logout, or expiry occurred.
      if (capturedEpoch === epoch && !tokens) {
        lastNotice = LOGOUT_REVOCATION_UNCONFIRMED_NOTICE;
        emit();
      }
      return {
        remoteRevoked: false,
        notice: LOGOUT_REVOCATION_UNCONFIRMED_NOTICE,
      };
    }
  }

  async function authorizedRequest<T>(
    executor: (accessToken: string) => Promise<T>,
  ): Promise<T> {
    const initialAccess = tokens?.access;
    if (!initialAccess) {
      throw new ApiError("Authentication required.", { status: 401 });
    }

    const capturedEpoch = epoch;

    try {
      return await executor(initialAccess);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) {
        throw error;
      }

      // Never replay a failed request under a different session after logout or account switch.
      if (capturedEpoch !== epoch) {
        throw new ApiError(SESSION_EXPIRED_NOTICE, { status: 401 });
      }

      // If another request in the same session already rotated the token while ours
      // was in flight, retry immediately with the newer access token.
      const latestAccess = tokens?.access;
      if (latestAccess && latestAccess !== initialAccess) {
        return executor(latestAccess);
      }

      const rotated = await refreshSession();
      if (capturedEpoch !== epoch) {
        throw new ApiError(SESSION_EXPIRED_NOTICE, { status: 401 });
      }
      return executor(rotated.access);
    }
  }

  /**
   * Executes an authorized request and clears the local session only if no
   * login, logout, or expiry changed the session epoch while it was in flight.
   */
  async function authorizedRequestThenClear<T>(
    executor: (accessToken: string) => Promise<T>,
    notice: string | null = null,
  ): Promise<T> {
    const capturedEpoch = epoch;
    const result = await authorizedRequest(executor);
    if (capturedEpoch === epoch) {
      clearSession(notice);
    }
    return result;
  }

  return {
    getSnapshot: (): AuthSnapshot => snapshot,
    getAccessToken: (): string | null => tokens?.access ?? null,
    isSessionActive: (): boolean => tokens !== null,
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setNotice: (notice: string | null) => {
      lastNotice = notice;
      emit();
    },
    clearNotice: () => {
      if (lastNotice === null) return;
      lastNotice = null;
      emit();
    },
    setSession,
    clearSession,
    loginWithPassword,
    loginWithGoogle,
    refreshSession,
    logout,
    authorizedRequest,
    authorizedRequestThenClear,
  };
}

export type AuthSessionStore = ReturnType<typeof createAuthSessionStore>;
