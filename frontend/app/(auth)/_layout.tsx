import { Redirect, Slot } from "expo-router";

import { AuthFlowProvider } from "@/features/auth/flow-provider";
import { useSession } from "@/features/auth/session-provider";

export default function AuthLayout() {
  const { status } = useSession();
  if (status === "restoring") return null;
  if (status === "student") return <Redirect href="/student" />;
  return <AuthFlowProvider><Slot /></AuthFlowProvider>;
}
