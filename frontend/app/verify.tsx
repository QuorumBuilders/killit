import { useQueryClient } from "@tanstack/react-query";
import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Screen } from "@/components/screen";
import { AppearancePicker } from "@/components/appearance-picker";
import { useTheme } from "@/components/theme-provider";

export default function VerificationScreen() {
  useQueryClient();
  const { resolvedTheme } = useTheme();

  return (
    <Screen>
      <View className="gap-3">
        <Text accessibilityRole="header" className="text-3xl font-bold text-foreground">
          Navigation is working.
        </Text>
        <Text className="text-base leading-7 text-muted-foreground">
          Expo Router opened this second screen. The application-level QueryClient provider is available.
        </Text>
      </View>
      <View className="gap-3 rounded-xl border border-border bg-surface p-4">
        <AppearancePicker />
        <Text className="text-sm text-muted-foreground">Active theme: {resolvedTheme}</Text>
      </View>
      <Link href="/foundation" asChild>
        <Pressable
          accessibilityRole="link"
          className="min-h-12 items-center rounded-xl bg-primary px-6 py-4 active:opacity-90 web:focus-visible:ring-2 web:focus-visible:ring-ring"
        >
          <Text className="text-base font-semibold text-primary-foreground">Return home</Text>
        </Pressable>
      </Link>
    </Screen>
  );
}
