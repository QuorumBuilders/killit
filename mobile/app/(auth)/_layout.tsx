import { Redirect, Slot, usePathname } from "expo-router";

import { AuthFlowProvider } from "@/features/auth/flow-provider";
import { useSession } from "@/features/auth/session-provider";

export default function AuthLayout() {
  const { status } = useSession();
  const pathname = usePathname();
  if (status === "restoring") return null;
  if (status === "student" && (pathname === "/login" || pathname === "/register")) {
    return <Redirect href="/home" />;
  }
  return <AuthFlowProvider><Slot /></AuthFlowProvider>;
}
