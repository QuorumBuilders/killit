import { Redirect } from "expo-router";
import { useState } from "react";

import { Action, AuthPage } from "@/features/auth/auth-ui";
import { useSession } from "@/features/auth/session-provider";

export default function StudentEntry() {
  const { status, signOut } = useSession();
  const [busy, setBusy] = useState(false);
  if (status === "restoring") return null;
  if (status === "guest") return <Redirect href="/login" />;
  return <AuthPage title="You’re signed in" description="Your Killit student session is active on this device.">
    <Action label="Log out" busy={busy} onPress={async () => { setBusy(true); await signOut(); }} />
  </AuthPage>;
}
