import { Pressable, Text, View } from "react-native";

import { useTheme } from "@/components/theme-provider";
import { THEME_PREFERENCES } from "@/constants/theme";

export function AppearancePicker() {
  const { preference, setPreference } = useTheme();
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-semibold text-muted-foreground">Appearance</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" className="flex-row gap-2">
        {THEME_PREFERENCES.map((option) => {
          const selected = preference === option;
          return (
            <Pressable key={option} accessibilityRole="radio" accessibilityLabel={option} aria-checked={selected}
              onPress={() => void setPreference(option)}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-lg border focus:border-ring web:focus-visible:ring-2 web:focus-visible:ring-ring ${
                selected ? "border-ring bg-secondary" : "border-border bg-surface-secondary"}`}>
              <Text className="text-sm font-semibold capitalize text-foreground">{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
