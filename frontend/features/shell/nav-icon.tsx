import { Image } from "react-native";

import { useTheme } from "@/components/theme-provider";
import colors from "@/constants/theme-colors.json";

const icons = {
  home: require("../../assets/navigation/home.png"),
  practice: require("../../assets/navigation/practice.png"),
  play: require("../../assets/navigation/play.png"),
  courses: require("../../assets/navigation/courses.png"),
  resources: require("../../assets/navigation/resources.png"),
  history: require("../../assets/navigation/history.png"),
  menu: require("../../assets/navigation/menu.png"),
  close: require("../../assets/navigation/close.png"),
};

export function NavIcon({ name, size = 24, tone = "foreground" }: {
  name: keyof typeof icons; size?: number; tone?: "foreground" | "muted-foreground" | "primary";
}) {
  const { resolvedTheme } = useTheme();
  return <Image aria-hidden fadeDuration={0} resizeMode="contain" source={icons[name]}
    style={{ width: size, height: size, tintColor: colors[resolvedTheme][tone] }} />;
}
