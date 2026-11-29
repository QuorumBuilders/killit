import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams } from "expo-router";
import { useForm } from "react-hook-form";

import { authApi } from "./api";
import { AuthField } from "./auth-field";
import { Action, AuthLink, AuthPage, Feedback, GoogleEntry } from "./auth-ui";
import { useAuthFlow } from "./flow-provider";
import { loginForm, type LoginRequest } from "./forms";
import { useSession } from "./session-provider";
import { useAuthAction } from "./use-auth-action";

export default function LoginScreen() {
  const { email } = useAuthFlow();
  const session = useSession();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  const form = useForm<LoginRequest>({ defaultValues: { email, password: "" }, resolver: zodResolver(loginForm) });
  const { busy, submit } = useAuthAction(form, authApi.login, (response) => session.signIn(response.data));
  return <AuthPage title="Log in to Killit" description="">
    <Feedback success message={notice === "verified" ? "Email verified. You can now log in." : notice === "reset" ? "Password reset. Log in with your new password." : undefined} />
    <Feedback message={session.notice} />
    <AuthField control={form.control} name="email" label="Email" kind="email" placeholder="you@example.edu" disabled={busy} />
    <AuthField control={form.control} name="password" label="Password" kind="password" autoComplete="current-password" onSubmit={submit} disabled={busy} />
    <AuthLink href="/password-reset" label="Forgot password?" />
    <Feedback message={form.formState.errors.root?.server?.message} />
    <Action label="Log in" onPress={submit} busy={busy} />
    <GoogleEntry />
    <AuthLink href="/register" label="Create an account" />
    <AuthLink href="/verify-email" label="Verify my email" />
  </AuthPage>;
}
