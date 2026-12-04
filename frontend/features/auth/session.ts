import { ApiError } from "@/services/api-error";
import { authApi } from "./api";
import { expiresAt, type TokenPair, type TokenStorage } from "./tokens";

export type SessionState = { notice?: string } & (
  | { status: "restoring" | "guest"; deadline?: undefined; sessionId?: undefined }
  | { status: "student"; deadline: number; sessionId: number }
);

export function createSession(storage: TokenStorage, publish: (state: SessionState) => void) {
  let tokens: TokenPair | null = null;
  let sessionId = 0;
  let pending = Promise.resolve();

  function serialized<Result>(action: () => Promise<Result>) {
    const result = pending.then(action);
    pending = result.then(() => {}, () => {});
    return result;
  }

  async function discard(notice?: string) {
    tokens = null;
    try {
      await storage.clear();
    } catch {
      notice = "Could not remove the saved session from this device.";
    }
    publish({ status: "guest", notice });
  }

  async function accept(pair: TokenPair, newSession = false) {
    const deadline = expiresAt(pair.access);
    if (deadline <= Date.now() || expiresAt(pair.refresh) <= Date.now()) {
      throw new ApiError("The server returned an unusable session. Log in again.");
    }
    try {
      await storage.write(pair);
    } catch {
      throw new ApiError("Could not save the session securely on this device.");
    }
    if (newSession) sessionId += 1;
    tokens = pair;
    publish({ status: "student", deadline, sessionId });
  }

  async function ensureAccess(rejectedToken?: string) {
    if (!tokens) return null;
    if (tokens.access !== rejectedToken && expiresAt(tokens.access) > Date.now()) return tokens.access;
    try {
      if (expiresAt(tokens.refresh) <= Date.now()) throw new ApiError("Your session expired. Log in again.");
      const response = await authApi.refresh(tokens.refresh);
      await accept(response.data);
      return response.data.access;
    } catch (error) {
      await discard(error instanceof ApiError ? error.message : "Could not renew your session. Log in again.");
      return null;
    }
  }

  return {
    restore: () => serialized(async () => {
      try {
        tokens = await storage.read();
        if (!tokens) return publish({ status: "guest" });
        sessionId += 1;
        const deadline = expiresAt(tokens.access);
        if (deadline > Date.now()) publish({ status: "student", deadline, sessionId });
        else await ensureAccess();
      } catch {
        await discard("Could not restore the saved session. Log in again.");
      }
    }),
    signIn: (pair: TokenPair) => serialized(() => accept(pair, true)),
    getAccessToken: (scope?: { sessionId: number; rejectedToken?: string }) => serialized(async () => (
      scope && scope.sessionId !== sessionId ? null : ensureAccess(scope?.rejectedToken)
    )),
    signOut: () => serialized(async () => {
      let notice: string | undefined;
      try {
        if (tokens) await authApi.logout(tokens.refresh);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) {
          notice = "Signed out on this device. Server sign-out could not be confirmed.";
        }
      }
      await discard(notice);
    }),
  };
}
