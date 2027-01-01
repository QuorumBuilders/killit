"use client";

import {
  type ReactNode,
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import type { GoogleRequest, LoginRequest } from "./schemas";
import {
  type AuthSessionStore,
  type AuthSnapshot,
  type LogoutResult,
  createAuthSessionStore,
} from "./session-store";

export type AuthContextValue = AuthSnapshot & {
  isAuthenticated: boolean;
  loginWithPassword: (input: LoginRequest) => Promise<void>;
  loginWithGoogle: (input: GoogleRequest) => Promise<void>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<LogoutResult>;
  isSessionActive: () => boolean;
  authorizedRequestThenClear: <T>(
    executor: (accessToken: string) => Promise<T>,
    notice?: string | null,
  ) => Promise<T>;
  authorizedRequest: <T>(
    executor: (accessToken: string) => Promise<T>,
  ) => Promise<T>;
  setNotice: (notice: string | null) => void;
  clearNotice: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const SERVER_SNAPSHOT: AuthSnapshot = {
  status: "unauthenticated",
  lastNotice: null,
};

export function AuthProvider({ children }: { children: ReactNode }) {
  // Instantiate per mounted provider so SSR never shares token state across requests.
  const [store] = useState<AuthSessionStore>(() => createAuthSessionStore());

  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => SERVER_SNAPSHOT,
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      ...snapshot,
      isAuthenticated: snapshot.status === "authenticated",
      loginWithPassword: store.loginWithPassword,
      loginWithGoogle: store.loginWithGoogle,
      refreshSession: async () => {
        await store.refreshSession();
      },
      logout: store.logout,
      isSessionActive: store.isSessionActive,
      authorizedRequestThenClear: store.authorizedRequestThenClear,
      authorizedRequest: store.authorizedRequest,
      setNotice: store.setNotice,
      clearNotice: store.clearNotice,
    }),
    [snapshot, store],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
