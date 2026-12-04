import { type PropsWithChildren, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { useInstitution } from "./institution-context";
import { NavIcon } from "./nav-icon";

const focus = "web:focus-visible:ring-2 web:focus-visible:ring-ring web:focus-visible:ring-inset";

function InstitutionSection() {
  const institution = useInstitution();
  const [expanded, setExpanded] = useState(false);
  return (
    <View className="gap-1 rounded-xl bg-surface-secondary p-1">
      <Pressable accessibilityRole="button" accessibilityLabel={`Institution: ${institution.code}`}
        aria-expanded={expanded} onPress={() => setExpanded(!expanded)}
        className={`min-h-[48px] flex-row items-center justify-between gap-3 rounded-lg px-3 py-2 active:bg-muted web:hover:bg-muted ${focus}`}>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-label text-xs text-muted-foreground">Institution</Text>
          <Text className="font-display text-base text-foreground">{institution.code}</Text>
        </View>
        <View aria-hidden className={`h-2.5 w-2.5 border-b-2 border-r-2 border-muted-foreground ${
          expanded ? "mt-1 -rotate-[135deg]" : "mb-1 rotate-45"
        }`} />
      </Pressable>
      {expanded && <View className="gap-1 px-3 pb-3">
        <Text className="font-label text-sm text-foreground">{institution.name}</Text>
        <Text className="font-body text-sm text-muted-foreground">FUTA is the default. Institution switching is not available yet.</Text>
      </View>}
    </View>
  );
}

export function SecondaryMenu({ visible, onClose, onDismiss, children }: PropsWithChildren<{
  visible: boolean; onClose: () => void; onDismiss: () => void;
}>) {
  const backdropEvents = Platform.OS === "web" ? { onClick: onClose }
    : { onStartShouldSetResponder: () => true, onResponderRelease: onClose };

  return (
    <Modal visible={visible} transparent onRequestClose={onClose} onDismiss={onDismiss}
      accessibilityLabel="Menu" statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>
        <View aria-hidden {...backdropEvents} className="absolute inset-0 bg-background opacity-70" />
        <SafeAreaView pointerEvents="box-none" style={{ flex: 1 }}>
          <View pointerEvents="box-none" className="min-h-0 flex-1 items-end px-3 pb-3 pt-14 web:md:px-6">
            <View accessibilityViewIsModal className="w-full max-w-sm shrink overflow-hidden rounded-xl border border-border bg-surface">
              <View className="flex-row items-center justify-between gap-3 px-4 py-1">
                <Text accessibilityRole="header" className="font-display text-lg text-foreground">Menu</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose}
                  className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-lg active:bg-muted web:hover:bg-muted ${focus}`}>
                  <NavIcon name="close" size={20} />
                </Pressable>
              </View>
              <ScrollView className="min-h-0 grow-0" contentContainerClassName="gap-3 px-3 pb-3" bounces={false}>
                <InstitutionSection />
                {children}
              </ScrollView>
            </View>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
