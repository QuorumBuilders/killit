import "../global.css";

import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";

import { AppProviders } from "@/components/app-providers";
import { useTheme } from "@/components/theme-provider";
import themeColors from "@/constants/theme-colors.json";

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}

function RootNavigator() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const color = (token: keyof typeof themeColors.light) => (
    Platform.OS === "web" ? `var(--${token})` : themeColors[resolvedTheme][token]
  );

  return (
    <NavigationThemeProvider
      value={{
        ...(isDark ? DarkTheme : DefaultTheme),
        colors: {
          primary: color("primary"),
          background: color("background"),
          card: color("surface"),
          text: color("foreground"),
          border: color("border"),
          notification: color("destructive"),
        },
      }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="student" options={{ headerShown: false }} />
        <Stack.Screen name="foundation" options={{ title: "Killit" }} />
        <Stack.Screen name="verify" options={{ title: "Foundation check" }} />
      </Stack>
    </NavigationThemeProvider>
  );
}
