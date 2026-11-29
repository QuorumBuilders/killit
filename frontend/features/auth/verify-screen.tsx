import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ApiError } from "@/services/api-error";
import { authApi } from "./api";
import { AuthField } from "./auth-field";
import { Action, AuthLink, AuthPage, Feedback } from "./auth-ui";
import { useAuthFlow, useRemainingSeconds } from "./flow-provider";
import { verifyForm, type VerifyRequest } from "./forms";
import { reportFormError, useAuthAction } from "./use-auth-action";

export default function VerifyEmailScreen() {
  const router = useRouter();
  const flow = useAuthFlow();
  const form = useForm<VerifyRequest>({ resolver: zodResolver(verifyForm), defaultValues: { email: flow.email, otp: "" } });
  const address = useWatch({ control: form.control, name: "email" }).trim();
  const remaining = useRemainingSeconds(flow.resendAt[address.toLowerCase()]);
  const [sent, setSent] = useState<{ email: string; message: string }>();
  const sending = useRef(false);
  const resend = useMutation({ mutationFn: authApi.resend, retry: false, gcTime: 0, networkMode: "always" });
  const verify = useAuthAction(form, authApi.verify, (_, { email }) => {
    flow.setEmail(email);
    router.replace({ pathname: "/login", params: { notice: "verified" } });
  });
  const busy = verify.busy || resend.isPending;

  async function sendAgain() {
    if (busy || sending.current || remaining) return;
    sending.current = true;
    try {
      if (!(await form.trigger("email", { shouldFocus: true }))) return;
      form.clearErrors();
      setSent(undefined);
      await resend.mutateAsync({ email: address }, {
        onSuccess: (response) => {
          flow.setEmail(address);
          flow.startCooldown(address);
          form.resetField("otp");
          setSent({ email: address, message: response.message });
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status === 429) flow.startCooldown(address, error.retryAfter);
          reportFormError(form, error);
        },
      }).catch(() => undefined);
    } finally {
      sending.current = false;
    }
  }

  return <AuthPage title="Verify your email" description="Enter the six-digit code from your Killit email. If it has expired, request a fresh code here.">
    <AuthField control={form.control} name="email" label="Email" kind="email" placeholder="you@example.edu" disabled={busy} />
    <AuthField control={form.control} name="otp" label="Verification code" kind="otp" disabled={busy} onSubmit={resend.isPending ? undefined : verify.submit} />
    <Feedback message={form.formState.errors.root?.server?.message} />
    <Feedback success message={sent?.email === address ? sent.message : undefined} />
    <Action label="Verify email" onPress={verify.submit} busy={verify.busy} disabled={resend.isPending} />
    <Action label={remaining ? `Resend in ${remaining}s` : "Resend code"} secondary onPress={sendAgain} busy={resend.isPending} disabled={verify.busy || remaining > 0} />
    <AuthLink href="/login" label="Back to login" />
  </AuthPage>;
}
