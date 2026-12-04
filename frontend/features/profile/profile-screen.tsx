import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Text, View } from "react-native";

import { AuthField } from "@/features/auth/auth-field";
import { Action, Feedback } from "@/features/auth/auth-ui";
import { useSession } from "@/features/auth/session-provider";
import { useAuthAction } from "@/features/auth/use-auth-action";
import { ShellPage } from "@/features/shell/shell-page";
import { ApiError } from "@/services/api-error";
import { type Profile, profileApi, type ProfileNames, profileNames } from "./api";

export function ProfileScreen() {
  const { sessionId, getAccessToken } = useSession();
  const queryClient = useQueryClient();
  const queryKey = ["profile", sessionId] as const;
  const getAccess = (rejectedToken?: string) => sessionId === undefined
    ? Promise.resolve(null)
    : getAccessToken({ sessionId, rejectedToken });
  const profile = useQuery({
    queryKey,
    enabled: sessionId !== undefined,
    queryFn: ({ signal }) => profileApi.get(getAccess, signal),
    retry: false,
  });

  return (
    <ShellPage title="Profile">
      {profile.data ? (
        <ProfileForm profile={profile.data} update={async (names) => {
          const saved = await profileApi.update(getAccess, names);
          queryClient.setQueriesData({ queryKey, exact: true }, () => saved);
          return saved;
        }} />
      ) : profile.isError ? (
        <>
          <Feedback message={profile.error instanceof ApiError ? profile.error.message : "Could not load your profile."} />
          <Action label="Retry profile" secondary busy={profile.isFetching} onPress={() => void profile.refetch()} />
        </>
      ) : (
        <Text accessibilityLiveRegion="polite" className="font-body text-muted-foreground">Loading profile…</Text>
      )}
    </ShellPage>
  );
}

function ProfileForm({ profile, update }: { profile: Profile; update: (names: ProfileNames) => Promise<Profile> }) {
  const { first_name, last_name } = profile;
  const form = useForm<ProfileNames>({
    defaultValues: { first_name, last_name },
    resolver: zodResolver(profileNames),
  });
  const { reset } = form;
  useEffect(() => { reset({ first_name, last_name }, { keepDirtyValues: true }); }, [first_name, last_name, reset]);
  const [saved, setSaved] = useState(false);
  const { busy, submit } = useAuthAction(form, update, (response) => {
    reset({ first_name: response.first_name, last_name: response.last_name });
    setSaved(true);
  });
  const { dirtyFields, errors } = form.formState;
  const changed = Boolean(dirtyFields.first_name || dirtyFields.last_name);

  return (
    <View className="gap-4 rounded-xl border border-border bg-surface p-4">
      <View className="gap-1">
        <Text className="font-label text-sm text-muted-foreground">Email</Text>
        <Text selectable className="font-body text-base text-foreground">{profile.email}</Text>
        <Text className="font-body text-sm text-muted-foreground">{profile.is_email_verified ? "Verified" : "Not verified"}</Text>
      </View>
      <AuthField control={form.control} name="first_name" label="First name" kind="text" autoComplete="given-name" disabled={busy} />
      <AuthField control={form.control} name="last_name" label="Last name" kind="text" autoComplete="family-name" disabled={busy} />
      <Feedback message={errors.root?.server?.message} />
      <Feedback success message={saved && !changed ? "Profile updated." : undefined} />
      <Action label="Save changes" disabled={!changed} busy={busy} onPress={() => { setSaved(false); void submit(); }} />
    </View>
  );
}
