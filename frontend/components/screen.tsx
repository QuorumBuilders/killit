import { type PropsWithChildren } from "react";
import { ScrollView, View } from "react-native";

export function Screen({ children, narrow = false }: PropsWithChildren<{ narrow?: boolean }>) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      className="flex-1 bg-background"
      contentContainerClassName="grow items-center justify-center px-6 py-10"
    >
      <View className={`w-full gap-6 ${narrow ? "max-w-[432px]" : "max-w-xl"}`}>{children}</View>
    </ScrollView>
  );
}
