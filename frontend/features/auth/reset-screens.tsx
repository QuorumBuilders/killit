import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useForm } from "react-hook-form";

import { authApi } from "./api";
import { AuthField } from "./auth-field";
import { Action, AuthLink, AuthPage, Feedback } from "./auth-ui";
import { useAuthFlow } from "./flow-provider";
import { emailForm, resetForm, type EmailRequest, type ResetRequest } from "./forms";
import { useAuthAction } from "./use-auth-action";

export function RequestResetScreen() {
  const router = useRouter();
  const flow = useAuthFlow();
  const form = useForm<EmailRequest>({ resolver: zodResolver(emailForm), defaultValues: { email: flow.email } });
  const { submit, busy } = useAuthAction(form, authApi.requestReset, (_, { email }) => {
    flow.setEmail(email);
    router.replace("/password-reset/confirm");
  });
  return <AuthPage section="Password reset · 1 of 2" title="Request a reset code" description="Enter your student account email. If it can be reset, we’ll send you a six-digit code.">
    <AuthField control={form.control} name="email" label="Email" kind="email" placeholder="you@example.edu" disabled={busy} onSubmit={submit} />
    <Feedback message={form.formState.errors.root?.server?.message} />
    <Action label="Send reset code" onPress={submit} busy={busy} />
    <AuthLink href="/password-reset/confirm" label="I already have a reset code" />
    <AuthLink href="/login" label="Back to login" />
  </AuthPage>;
}

export function ConfirmResetScreen() {
  const router = useRouter();
  const flow = useAuthFlow();
  const form = useForm<ResetRequest>({ resolver: zodResolver(resetForm),
    defaultValues: { email: flow.email, otp: "", new_password: "", password_confirmation: "" } });
  const { submit, busy } = useAuthAction(form, authApi.confirmReset, (_, { email }) => {
    flow.setEmail(email);
    router.replace({ pathname: "/login", params: { notice: "reset" } });
  });
  const field = { control: form.control, disabled: busy };
  return <AuthPage section="Password reset · 2 of 2" title="Set a new password" description="Use the reset code from your email and choose a new password for Killit.">
    <AuthField {...field} name="email" label="Email" kind="email" placeholder="you@example.edu" />
    <AuthField {...field} name="otp" label="Reset code" kind="otp" />
    <AuthField {...field} name="new_password" label="New password" kind="password" autoComplete="new-password" placeholder="At least 8 characters" />
    <AuthField {...field} name="password_confirmation" label="Confirm new password" kind="password" autoComplete="new-password" onSubmit={submit} />
    <Feedback message={form.formState.errors.root?.server?.message} />
    <Action label="Reset password" onPress={submit} busy={busy} />
    <AuthLink href="/password-reset" label="Request another reset code" />
    <AuthLink href="/login" label="Back to login" />
  </AuthPage>;
}
