import { Redirect, Slot } from "expo-router";

import { useSession } from "@/features/auth/session-provider";
import { AppShell } from "@/features/shell/app-shell";

export default function ProtectedLayout() {
  const session = useSession();
  if (session.status === "restoring") return null;
  if (session.status === "guest") return <Redirect href="/login" />;

  return <AppShell key={session.sessionId}><Slot /></AppShell>;
}
