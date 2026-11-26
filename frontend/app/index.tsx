import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Screen } from "@/components/screen";

export default function HomeScreen() {
  return (
    <Screen>
      <View className="gap-3">
        <Text className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
          Killit frontend foundation
        </Text>
        <Text accessibilityRole="header" className="text-4xl font-bold text-slate-900">
          Killit is running.
        </Text>
        <Text className="text-base leading-7 text-slate-600">
          One Expo application for web, Android and iOS. This screen uses NativeWind styling.
        </Text>
      </View>
      <View className="gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <Text className="text-lg font-semibold text-emerald-900">Ready for development</Text>
        <Text className="text-base leading-6 text-emerald-800">
          These verification screens work without a backend connection.
        </Text>
      </View>
      <Link href="/verify" asChild>
        <Pressable
          accessibilityRole="link"
          className="items-center rounded-xl bg-emerald-700 px-6 py-4 active:bg-emerald-800"
        >
          <Text className="text-base font-semibold text-white">Open foundation check</Text>
        </Pressable>
      </Link>
    </Screen>
  );
}
