import { useQueryClient } from "@tanstack/react-query";
import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Screen } from "@/components/screen";

export default function VerificationScreen() {
  useQueryClient();

  return (
    <Screen>
      <View className="gap-3">
        <Text accessibilityRole="header" className="text-3xl font-bold text-slate-900">
          Navigation is working.
        </Text>
        <Text className="text-base leading-7 text-slate-600">
          Expo Router opened this second screen. The application-level QueryClient provider is available.
        </Text>
      </View>
      <Link href="/" asChild>
        <Pressable
          accessibilityRole="link"
          className="items-center rounded-xl bg-slate-900 px-6 py-4 active:bg-slate-700"
        >
          <Text className="text-base font-semibold text-white">Return home</Text>
        </Pressable>
      </Link>
    </Screen>
  );
}
