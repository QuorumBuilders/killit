import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SplashScreen from "expo-splash-screen";
import { vars } from "nativewind";
import { createContext, type PropsWithChildren, useContext, useLayoutEffect, useState } from "react";
import { Appearance, Platform, useColorScheme, View } from "react-native";

import {
  DEFAULT_THEME_PREFERENCE,
  parseThemePreference,
  type ResolvedTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/constants/theme";
import themeColors from "@/constants/theme-colors.json";

type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const isWeb = Platform.OS === "web";
const nativeThemeStyles = {
  light: vars(themeColors.light),
  dark: vars(themeColors.dark),
};

if (!isWeb) {
  void SplashScreen.preventAutoHideAsync().catch(() => undefined);
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const colorScheme = useColorScheme();
  const [preference, setThemePreference] = useState<ThemePreference>(DEFAULT_THEME_PREFERENCE);
  const [ready, setReady] = useState(false);
  const resolvedTheme = preference === "system"
    ? (ready && colorScheme === "dark" ? "dark" : "light")
    : preference;

  useLayoutEffect(() => {
    if (isWeb) {
      try {
        setThemePreference(parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY)));
      } catch {
        setThemePreference(DEFAULT_THEME_PREFERENCE);
      }
      setReady(true);
      return;
    }

    let mounted = true;
    void AsyncStorage.getItem(THEME_STORAGE_KEY)
      .catch(() => null)
      .then((savedPreference) => {
        if (mounted) {
          setThemePreference(parseThemePreference(savedPreference));
          setReady(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (ready && !isWeb) {
      Appearance.setColorScheme(preference === "system" ? "auto" : preference);
    }
  }, [preference, ready]);

  useLayoutEffect(() => {
    if (isWeb && ready) {
      const root = document.documentElement;
      root.dataset.theme = resolvedTheme;
      root.classList.toggle("dark", resolvedTheme === "dark");
    }
  }, [ready, resolvedTheme]);

  async function setPreference(nextPreference: ThemePreference) {
    setThemePreference(nextPreference);
    try {
      if (isWeb) {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextPreference);
      } else {
        await AsyncStorage.setItem(THEME_STORAGE_KEY, nextPreference);
      }
    } catch (error) {
      console.warn("Could not save the theme preference.", error);
    }
  }

  if (!isWeb && !ready) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ preference, resolvedTheme, setPreference }}>
      <View
        className="flex-1 bg-background"
        style={isWeb ? undefined : nativeThemeStyles[resolvedTheme]}
        onLayout={isWeb ? undefined : SplashScreen.hide}
      >
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error("useTheme must be used inside ThemeProvider.");
  }
  return theme;
}
