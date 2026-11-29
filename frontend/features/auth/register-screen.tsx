import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useForm } from "react-hook-form";

import { authApi } from "./api";
import { AuthField } from "./auth-field";
import { Action, AuthLink, AuthPage, Feedback, GoogleEntry } from "./auth-ui";
import { useAuthFlow } from "./flow-provider";
import { registerForm, type RegistrationRequest } from "./forms";
import { useAuthAction } from "./use-auth-action";

export default function RegisterScreen() {
  const router = useRouter();
  const flow = useAuthFlow();
  const form = useForm<RegistrationRequest>({ resolver: zodResolver(registerForm),
    defaultValues: { first_name: "", last_name: "", email: "", password: "", password_confirmation: "" } });
  const { busy, submit } = useAuthAction(form, authApi.register, (_, { email }) => {
    flow.setEmail(email);
    flow.startCooldown(email);
    router.replace("/verify-email");
  });
  const field = { control: form.control, disabled: busy };
  return <AuthPage title="Create account" description="">
    <AuthField {...field} name="first_name" label="First name" autoComplete="given-name" placeholder="Optional" />
    <AuthField {...field} name="last_name" label="Last name" autoComplete="family-name" placeholder="Optional" />
    <AuthField {...field} name="email" label="Email" kind="email" placeholder="you@example.edu" />
    <AuthField {...field} name="password" label="Password" kind="password" autoComplete="new-password" placeholder="At least 8 characters" />
    <AuthField {...field} name="password_confirmation" label="Confirm password" kind="password" autoComplete="new-password" onSubmit={submit} />
    <Feedback message={form.formState.errors.root?.server?.message} />
    <Action label="Create account" onPress={submit} busy={busy} />
    <GoogleEntry />
    <AuthLink href="/login" label="Already have an account? Log in" />
  </AuthPage>;
}
