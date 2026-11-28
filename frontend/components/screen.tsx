import { type PropsWithChildren } from "react";
import { ScrollView, View } from "react-native";

export function Screen({ children }: PropsWithChildren) {
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="grow items-center justify-center px-6 py-10"
    >
      <View className="w-full max-w-xl gap-6">{children}</View>
    </ScrollView>
  );
}
