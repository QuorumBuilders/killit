import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AppProviders } from "@/components/app-providers";

export default function RootLayout() {
  return (
    <AppProviders>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ title: "Killit" }} />
        <Stack.Screen name="verify" options={{ title: "Foundation check" }} />
      </Stack>
    </AppProviders>
  );
}
