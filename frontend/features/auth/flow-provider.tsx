import { createContext, type PropsWithChildren, useContext, useEffect, useState } from "react";

type AuthFlow = {
  email: string;
  setEmail: (email: string) => void;
  resendAt: Record<string, number>;
  startCooldown: (email: string, seconds?: number) => void;
};

const FlowContext = createContext<AuthFlow | null>(null);
export function AuthFlowProvider({ children }: PropsWithChildren) {
  const [email, setEmail] = useState("");
  const [resendAt, setResendAt] = useState<Record<string, number>>({});
  function startCooldown(address: string, seconds = 60) {
    setResendAt((previous) => ({ ...previous, [address.trim().toLowerCase()]: Date.now() + seconds * 1000 }));
  }
  return <FlowContext.Provider value={{ email, setEmail, resendAt, startCooldown }}>{children}</FlowContext.Provider>;
}

export function useAuthFlow() {
  const flow = useContext(FlowContext);
  if (!flow) throw new Error("useAuthFlow requires an AuthFlowProvider.");
  return flow;
}

export function useRemainingSeconds(deadline = 0) {
  const [, tick] = useState(0);
  const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const running = remaining > 0;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => tick((count) => count + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return remaining;
}
