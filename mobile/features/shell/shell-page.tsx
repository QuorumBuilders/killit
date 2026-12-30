import type { PropsWithChildren } from "react";
import { ScrollView, Text, View } from "react-native";

export function ShellPage({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
      <View className="mx-auto w-full max-w-5xl gap-6 px-4 py-7 web:md:px-8">
        <View className="border-b border-border pb-4">
          <Text accessibilityRole="header" className="font-display text-[30px] leading-[38px] text-foreground">{title}</Text>
        </View>
        {children && <View className="w-full max-w-lg gap-4">{children}</View>}
      </View>
    </ScrollView>
  );
}
