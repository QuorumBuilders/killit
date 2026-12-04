import { useFonts } from "expo-font";
import { Image } from "react-native";

import { useTheme } from "@/components/theme-provider";

const fonts = {
  SoraBold: require("@expo-google-fonts/sora/700Bold/Sora_700Bold.ttf"),
  DMSans: require("@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf"),
  DMSansSemiBold: require("@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf"),
};

const wordmarks = {
  light: require("../assets/3x/wordmark-navy-orange.png"),
  dark: require("../assets/3x/wordmark-white-orange.png"),
};

export function useBrandFonts() {
  useFonts(fonts);
}

export function Wordmark({ width = 80 , height = 28 }: { width?: number; height?: number }) {
  const { resolvedTheme } = useTheme();
  return <Image accessible accessibilityRole="image" accessibilityLabel="Killit"
    source={wordmarks[resolvedTheme]} resizeMode="contain" style={{ width, height }} />;
}
