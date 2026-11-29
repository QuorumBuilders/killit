import { createContext, type PropsWithChildren, useContext, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

import { createSession, type SessionState } from "./session";
import { tokenStorage } from "./token-storage";

const SessionContext = createContext<(SessionState & ReturnType<typeof createSession>) | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ status: Platform.OS === "web" ? "guest" : "restoring" });
  const [session] = useState(() => createSession(tokenStorage, setState));

  useEffect(() => { if (Platform.OS !== "web") void session.restore(); }, [session]);
  useEffect(() => {
    if (!state.deadline) return;
    const refresh = () => { void session.getAccessToken(); };
    const timer = setTimeout(refresh, Math.max(0, state.deadline - Date.now()) + 1);
    const listener = AppState.addEventListener("change", (activity) => { if (activity === "active") refresh(); });
    return () => { clearTimeout(timer); listener.remove(); };
  }, [session, state.deadline]);

  return <SessionContext.Provider value={{ ...session, ...state }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession requires a SessionProvider.");
  return session;
}
