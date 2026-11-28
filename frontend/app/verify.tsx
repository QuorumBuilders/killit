import { useQueryClient } from "@tanstack/react-query";
import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Screen } from "@/components/screen";
import { useTheme } from "@/components/theme-provider";
import { THEME_PREFERENCES } from "@/constants/theme";

export default function VerificationScreen() {
  useQueryClient();
  const { preference, resolvedTheme, setPreference } = useTheme();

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
        <Text className="text-base font-semibold text-foreground">Appearance</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" className="flex-row gap-2">
          {THEME_PREFERENCES.map((option) => {
            const selected = preference === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                className={`min-h-12 flex-1 items-center justify-center rounded-lg border web:focus-visible:ring-2 web:focus-visible:ring-ring ${
                  selected ? "border-ring bg-secondary" : "border-border bg-surface-secondary"
                }`}
                onPress={() => void setPreference(option)}
              >
                <Text className={`text-sm font-semibold capitalize ${selected ? "text-secondary-foreground" : "text-foreground"}`}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text className="text-sm text-muted-foreground">Active theme: {resolvedTheme}</Text>
      </View>
      <Link href="/" asChild>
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
