import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Screen } from "@/components/screen";

export default function FoundationScreen() {
  return (
    <Screen>
      <View className="gap-3">
        <Text className="text-sm font-semibold text-muted-foreground">Killit frontend foundation</Text>
        <Text accessibilityRole="header" className="text-4xl font-bold text-foreground">
          Killit is running.
        </Text>
        <Text className="text-base leading-7 text-muted-foreground">
          One Expo application for web, Android and iOS. This screen uses NativeWind styling.
        </Text>
      </View>
      <View className="gap-2 rounded-xl border border-border bg-surface p-5">
        <Text className="text-lg font-semibold text-foreground">Ready for development</Text>
        <Text className="text-base leading-6 text-muted-foreground">
          These verification screens work without a backend connection.
        </Text>
      </View>
      <Link href="/verify" asChild>
        <Pressable
          accessibilityRole="link"
          className="min-h-12 items-center rounded-xl bg-primary px-6 py-4 active:opacity-90 web:focus-visible:ring-2 web:focus-visible:ring-ring"
        >
          <Text className="text-base font-semibold text-primary-foreground">Open foundation check</Text>
        </Pressable>
      </Link>
    </Screen>
  );
}
