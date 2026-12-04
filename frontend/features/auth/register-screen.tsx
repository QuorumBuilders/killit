import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useForm } from "react-hook-form";

import { authApi } from "./api";
import { AuthField } from "./auth-field";
import { Action, AuthLink, AuthPage, Feedback, GoogleEntry } from "./auth-ui";
import { useAuthFlow } from "./flow-provider";
import { registerForm, type RegistrationRequest } from "./forms";
import { useAuthAction } from "./use-auth-action";
import {Text, View} from "react-native";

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
    <AuthField {...field} name="first_name" label="" autoComplete="given-name" placeholder="First name (optional)" />
    <AuthField {...field} name="last_name" label="" autoComplete="family-name" placeholder="Last name (optional)" />
    <AuthField {...field} name="email" label="" kind="email" placeholder="Email (example@email.com)" />
    <AuthField {...field} name="password" label="" kind="password" autoComplete="new-password" placeholder="Password (At least 8 characters)" />
    <AuthField {...field} name="password_confirmation" label="" kind="password" autoComplete="new-password" placeholder="Confirm password" onSubmit={submit} />
    <Feedback message={form.formState.errors.root?.server?.message} />
    <Action label="Create account" onPress={submit} busy={busy} />
    <GoogleEntry />
    <View className="flex-row gap-1">
        <Text className="font-label pt-4 text-muted-foreground">New user?</Text>
        <AuthLink href="/login" label="Log in" />
    </View>
  </AuthPage>;
}
