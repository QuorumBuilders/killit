import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import { Appearance } from "react-native";
import { registerCSS, setupAllComponents } from "react-native-css-interop/test";

import { THEME_STORAGE_KEY } from "@/constants/theme";
import colors from "@/constants/theme-colors.json";
import { routes } from "./routes";
import { savedSession } from "./auth-fixtures";

jest.unmock("react-native/Libraries/Utilities/useColorScheme");

let css: string;

beforeAll(() => {
  css = execFileSync(
    process.execPath,
    [
      require.resolve("tailwindcss/lib/cli.js"),
      "--input",
      resolve("global.css"),
      "--config",
      resolve("tailwind.config.js"),
    ],
    {
      encoding: "utf8",
      env: { ...process.env, NATIVEWIND_OS: "ios" },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
}, 30_000);

beforeEach(async () => {
  await AsyncStorage.clear();
  setupAllComponents();
  registerCSS(css, { inlineRem: 14 });
});

it("compiles the app's Tailwind classes and applies NativeWind styles", async () => {
  savedSession();
  await renderRouter(routes, { initialUrl: "/foundation" });

  expect(screen.getByText("Killit is running.")).toHaveStyle({
    fontWeight: "700",
    fontSize: 31.5,
  });
  expect(screen.getByRole("link", { name: "Open foundation check" })).toHaveStyle({
    paddingTop: 14,
    paddingBottom: 14,
    borderRadius: 10.5,
  });
});

const authRoutes = [
  ["/login", "Log in"], ["/register", "Create account"], ["/verify-email", "Verify email"],
  ["/password-reset", "Send reset code"], ["/password-reset/confirm", "Reset password"],
] as const;

const expectedWordmarks = {
  light: require("@/assets/3x/wordmark-navy-orange.png"),
  dark: require("@/assets/3x/wordmark-white-orange.png"),
};

it.each(authRoutes)("renders %s with resolved light and dark control styles", async (route, action) => {
  await renderRouter(routes, { initialUrl: route });
  for (const mode of ["light", "dark"] as const) {
    await fireEvent.press(screen.getByRole("radio", { name: mode }));
    const tokens = colors[mode];
    expect(screen.getByTestId("auth-page")).toHaveStyle({ backgroundColor: tokens.background });
    const wordmark = screen.getByRole("image", { name: "Killit" });
    expect(wordmark).toHaveProp("source", expectedWordmarks[mode]);
    expect(wordmark).toHaveProp("resizeMode", "contain");
    expect(wordmark).toHaveStyle({ width: 80, height: 28 });
    expect(screen.getByRole("header")).toHaveStyle({ color: tokens.foreground });
    expect(screen.getByRole("button", { name: action })).toHaveStyle({ backgroundColor: tokens.primary });
    expect(screen.getByTestId("field-email")).toHaveStyle({ backgroundColor: tokens.surface });
    const email = screen.getByLabelText("Email");
    expect(email).toHaveStyle({ color: tokens.foreground });
    expect(email).toHaveProp("keyboardAppearance", mode);
    expect(email).toHaveProp("placeholderTextColor", tokens["muted-foreground"]);
    const otp = screen.queryByLabelText(/^(Verification code|Reset code)$/);
    if (otp) {
      expect(otp).toHaveProp("selectionColor", tokens.ring);
      await fireEvent(otp, "focus");
      expect(screen.getByTestId("field-otp")).toHaveStyle({ borderColor: tokens.ring });
      await fireEvent(otp, "blur");
    }
    const toggle = screen.queryByRole("button", { name: /^Show (password|new password)$/ });
    if (toggle) {
      expect(screen.getAllByText("Show")[0]).toHaveStyle({ color: tokens.foreground });
      await fireEvent.press(toggle);
      await fireEvent.press(screen.getByRole("button", { name: /^Hide (password|new password)$/ }));
    }
    await fireEvent.press(screen.getByRole("button", { name: action }));
    expect(screen.getByText(/Enter a valid email address/)).toHaveStyle({ color: tokens.destructive });
  }
});

it("tracks device changes in system mode, keeps a manual override across routes and restores it after remount", async () => {
  let device: "light" | "dark" = "light";
  const listeners = new Set<() => void>();
  const scheme = jest.spyOn(Appearance, "getColorScheme").mockImplementation(() => device);
  const subscribe = jest.spyOn(Appearance, "addChangeListener").mockImplementation((callback) => {
    const handler = () => callback({ colorScheme: device });
    listeners.add(handler);
    return { remove: () => listeners.delete(handler) };
  });
  async function changeDevice(next: typeof device) {
    await act(() => { device = next; for (const listener of listeners) listener(); });
  }
  try {
    await renderRouter(routes, { initialUrl: "/login" });
    expect(screen.getByRole("radio", { name: "system", checked: true })).toBeOnTheScreen();
    await changeDevice("dark");
    expect(screen.getByTestId("auth-page")).toHaveStyle({ backgroundColor: colors.dark.background });
    expect(screen.getByRole("image", { name: "Killit" })).toHaveProp("source", expectedWordmarks.dark);
    await fireEvent.press(screen.getByRole("radio", { name: "light" }));
    await fireEvent.press(screen.getByRole("link", { name: "Create a student account" }));
    await changeDevice("light"); await changeDevice("dark");
    expect(screen.getByTestId("auth-page")).toHaveStyle({ backgroundColor: colors.light.background });
    expect(screen.getByRole("image", { name: "Killit" })).toHaveProp("source", expectedWordmarks.light);
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    await screen.unmount();
    await renderRouter(routes, { initialUrl: "/verify-email" });
    expect(screen.getByRole("radio", { name: "light", checked: true })).toBeOnTheScreen();
    expect(screen.getByLabelText("Verification code")).toHaveProp("keyboardAppearance", "light");
    await fireEvent.press(screen.getByRole("radio", { name: "system" }));
    expect(screen.getByTestId("auth-page")).toHaveStyle({ backgroundColor: colors.dark.background });
  } finally { scheme.mockRestore(); subscribe.mockRestore(); }
});
