import { Redirect } from "expo-router";

import { useSession } from "@/features/auth/session-provider";

export default function Entry() {
  const { status } = useSession();
  if (status === "restoring") return null;
  return <Redirect href={status === "student" ? "/student" : "/login"} />;
}
