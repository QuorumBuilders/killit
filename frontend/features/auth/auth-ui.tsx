import { useFonts } from "expo-font";
import { type Href, Link } from "expo-router";
import type { PropsWithChildren } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppearancePicker } from "@/components/appearance-picker";
import { Screen } from "@/components/screen";
import { useTheme } from "@/components/theme-provider";
import palette from "@/constants/theme-colors.json";

const fonts = {
  SoraBold: require("@expo-google-fonts/sora/700Bold/Sora_700Bold.ttf"),
  DMSans: require("@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf"),
  DMSansSemiBold: require("@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf"),
};

const wordmarks = {
  light: require("../../assets/3x/wordmark-navy-orange.png"),
  dark: require("../../assets/3x/wordmark-white-orange.png"),
};

export function AuthPage({ title, description, children }: PropsWithChildren<{
  title: string; description: string; section?: string;
}>) {
  useFonts(fonts);
  const { resolvedTheme } = useTheme();
  return (
    <View className="flex-1 bg-background" testID="auth-page"><SafeAreaView style={{ flex: 1 }}>
      <Screen narrow>
        <View className="gap-5">
          <View className="flex-row flex-wrap items-center gap-x-3">
            <Image
              accessible
              accessibilityRole="image"
              accessibilityLabel="Killit"
              style={{ width: 80, height: 28 }}
              resizeMode="contain"
              source={wordmarks[resolvedTheme]}
            />
          </View>
          <View className="gap-1.5">
            <Text accessibilityRole="header" className="font-display text-[30px] leading-[38px] text-foreground">{title}</Text>
            <Text className="font-body text-[16px] leading-[24px] text-muted-foreground">{description}</Text>
          </View>
        </View>
        <View className="gap-3">{children}</View>
        <View className="border-t border-border pt-4"><AppearancePicker /></View>
      </Screen>
    </SafeAreaView></View>
  );
}

export function Feedback({ message, success = false }: { message?: string; success?: boolean }) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
      className={`font-label text-[14px] leading-[20px] ${success ? "text-success" : "text-destructive"}`}>
      {success ? "✓ " : "× "}{message}
    </Text>
  );
}

export function Action({ label, onPress, busy = false, disabled = false, secondary = false }: {
  label: string; onPress?: () => void; busy?: boolean; disabled?: boolean; secondary?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const inactive = busy || disabled;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} aria-busy={busy} aria-disabled={inactive}
      disabled={inactive} onPress={() => { onPress?.(); }}
      className={`min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 focus:border-ring web:focus-visible:ring-2 web:focus-visible:ring-ring ${
        inactive ? "border-border bg-muted" : secondary ? "border-input bg-surface active:bg-secondary" : "border-primary bg-primary active:opacity-90"}`}>
      {busy && <ActivityIndicator accessibilityLabel="Submitting" color={palette[resolvedTheme]["muted-foreground"]} />}
      <Text className={`font-display text-[18px] leading-[25px] ${inactive ? "text-muted-foreground" : secondary ? "text-foreground" : "text-primary-foreground"}`}>{label}</Text>
    </Pressable>
  );
}

export function AuthLink({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} replace asChild>
      <Pressable accessibilityRole="link" className="min-h-[44px] justify-center rounded-md web:focus-visible:ring-2 web:focus-visible:ring-ring">
        <Text className="font-label text-[16px] text-foreground underline">{label}</Text>
      </Pressable>
    </Link>
  );
}

export function GoogleEntry() {
  return <View className="gap-1.5">
    <Action label="Continue with Google" disabled secondary />
    <Text className="font-body text-[14px] leading-[20px] text-muted-foreground">Google sign-in is not available yet. Use email instead.</Text>
  </View>;
}
