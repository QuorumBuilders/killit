import { Link, usePathname } from "expo-router";
import { type ComponentRef, type PropsWithChildren, useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useBrandFonts, Wordmark } from "@/components/brand";
import { useSession } from "@/features/auth/session-provider";
import { InstitutionProvider } from "./institution-context";
import { NavIcon } from "./nav-icon";
import { SecondaryMenu } from "./secondary-menu";

const mainDestinations = [
  { href: "/home", label: "Home", icon: "home" },
  { href: "/practice", label: "Practice", icon: "practice" },
  { href: "/playit", label: "PLAY!T", icon: "play" },
  { href: "/courses", label: "Courses", icon: "courses" },
  { href: "/resources", label: "Resources", icon: "resources" },
] as const;
const history = { href: "/history", label: "History", icon: "history" } as const;
const accountDestinations = [
  { href: "/settings", label: "Settings" },
  { href: "/profile", label: "Profile" },
] as const;

type Destination = (typeof mainDestinations)[number] | typeof history | (typeof accountDestinations)[number];
const focusClass = "web:focus-visible:ring-2 web:focus-visible:ring-ring web:focus-visible:ring-inset";

function NavLink({ destination, selected, compact, onPress }: {
  destination: Destination; selected: boolean; compact?: boolean; onPress?: () => void;
}) {
  const current = Platform.OS === "web" ? { "aria-current": selected ? "page" : undefined } : { accessibilityState: { selected } };
  return (
    <Link href={destination.href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={destination.label} {...current} onPress={onPress}
        className={`rounded-lg active:bg-muted web:hover:bg-muted ${focusClass} ${
          compact ? "min-h-16 min-w-0 flex-1 items-center gap-1 px-0.5 py-1.5" : `min-h-[48px] flex-row items-center gap-3 px-3 py-2 ${selected ? "bg-muted" : ""}`
        }`}>
        {compact && <View aria-hidden className={`h-0.5 w-3 rounded-full ${selected ? "bg-primary" : "bg-transparent"}`} />}
        {"icon" in destination && <NavIcon name={destination.icon} size={compact ? 24 : 20}
          tone={selected ? "primary" : "muted-foreground"} />}
        <Text className={`${compact && destination.href === "/playit" ? "font-display" : "font-label"} ${
          selected ? "text-foreground" : "text-muted-foreground"
        } ${compact ? "text-center text-[12px] leading-4" : "text-[15px]"}`}>
          {destination.label}
        </Text>
      </Pressable>
    </Link>
  );
}

function Logout() {
  const { signOut } = useSession();
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Logout" disabled={busy} aria-busy={busy}
      className={`min-h-[48px] justify-center rounded-lg px-3 py-2 active:bg-muted web:hover:bg-muted ${focusClass}`}
      onPress={async () => {
        if (locked.current) return;
        locked.current = true;
        setBusy(true);
        await signOut();
      }}>
      <Text className="font-label text-[15px] text-foreground">{busy ? "Signing out…" : "Logout"}</Text>
    </Pressable>
  );
}

function Sidebar({ pathname }: { pathname: string }) {
  return (
    <ScrollView className="w-56 grow-0 border-r border-border bg-surface" contentContainerClassName="gap-5 px-4 py-5">
      <View className="px-3 pb-1"><Wordmark width={96} /></View>
      <View role="navigation" accessibilityLabel="Main navigation" className="gap-1">
        {[...mainDestinations, history].map((destination) => (
          <NavLink key={destination.href} destination={destination} selected={pathname === destination.href} />
        ))}
      </View>
      <View role="navigation" accessibilityLabel="Account" className="gap-1 border-t border-border pt-4">
        <Text accessibilityRole="header" className="px-3 py-1 font-label text-xs uppercase tracking-wider text-muted-foreground">Account</Text>
        {accountDestinations.map((destination) => (
          <NavLink key={destination.href} destination={destination} selected={pathname === destination.href} />
        ))}
        <Logout />
      </View>
    </ScrollView>
  );
}

function ShellHeader({ compact, pathname }: { compact: boolean; pathname: string }) {
  const menuTrigger = useRef<ComponentRef<typeof Pressable>>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  useEffect(() => { setMenuOpen(false); }, [pathname, compact]);

  return (
    <>
      <View role="banner" className={`min-h-14 flex-row items-center border-b border-border bg-background px-3 web:md:px-6 ${
        compact ? "justify-between" : "justify-end"
      }`}>
        <Pressable accessibilityRole="link" accessibilityLabel="Home">
          
        </Pressable>
        <Pressable ref={menuTrigger} accessibilityRole="button" accessibilityLabel="Menu" aria-expanded={menuOpen} aria-haspopup="dialog"
          onPress={() => setMenuOpen(true)}
          className={`min-h-[48px] min-w-[48px] flex-row items-center justify-center ml-auto gap-2 rounded-lg px-2 active:bg-muted web:hover:bg-muted ${focusClass}`}>
          <NavIcon name="menu" size={28} />
          {!compact && <Text className="font-label text-sm text-foreground">Menu</Text>}
        </Pressable>
      </View>
      <SecondaryMenu visible={menuOpen} onClose={closeMenu}
        onDismiss={() => { if (Platform.OS === "web") menuTrigger.current?.focus(); }}>
        {compact && <View role="navigation" accessibilityLabel="More destinations">
          <NavLink destination={history} selected={pathname === history.href} onPress={closeMenu} />
          <View className="mt-2 border-t border-border pt-2">
            <Text accessibilityRole="header" className="px-3 py-1 font-label text-xs text-muted-foreground">Account</Text>
            {accountDestinations.map((destination) => (
              <NavLink key={destination.href} destination={destination} selected={pathname === destination.href} onPress={closeMenu} />
            ))}
            <Logout />
          </View>
        </View>}
      </SecondaryMenu>
    </>
  );
}

export function AppShell({ children }: PropsWithChildren) {
  useBrandFonts();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const compact = Platform.OS !== "web" || width < 768;

  return (
    <InstitutionProvider>
      <View className="flex-1 bg-background" testID="app-shell">
        <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1 }}>
          <View className="flex-1 flex-row">
            {!compact && <Sidebar pathname={pathname} />}
            <View className="min-w-0 flex-1">
              <ShellHeader compact={compact} pathname={pathname} />
              <View role="main" className="min-h-0 flex-1 bg-background">{children}</View>
              {compact && (
                <View className="border-t border-border bg-surface">
                  <SafeAreaView edges={["bottom"]}>
                    <View role="navigation" accessibilityLabel="Main navigation" className="flex-row">
                      {mainDestinations.map((destination) => (
                        <NavLink key={destination.href} destination={destination} selected={pathname === destination.href} compact />
                      ))}
                    </View>
                  </SafeAreaView>
                </View>
              )}
            </View>
          </View>
        </SafeAreaView>
      </View>
    </InstitutionProvider>
  );
}
