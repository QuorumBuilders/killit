import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

import { renderRouter, screen } from "expo-router/testing-library";
import { registerCSS, setupAllComponents } from "react-native-css-interop/test";

import RootLayout from "@/app/_layout";
import HomeScreen from "@/app/index";
import VerificationScreen from "@/app/verify";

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

it("compiles the app's Tailwind classes and applies NativeWind styles", async () => {
  setupAllComponents();
  registerCSS(css, { inlineRem: 14 });

  await renderRouter(
    { _layout: RootLayout, index: HomeScreen, verify: VerificationScreen },
    { initialUrl: "/" },
  );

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
