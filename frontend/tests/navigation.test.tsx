import { fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";

import RootLayout from "@/app/_layout";
import HomeScreen from "@/app/index";
import VerificationScreen from "@/app/verify";

const routes = {
  _layout: RootLayout,
  index: HomeScreen,
  verify: VerificationScreen,
};

it("renders offline, navigates to the verification screen and returns home", async () => {
  await renderRouter(routes, { initialUrl: "/" });

  expect(screen.getByText("Killit is running.")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("link", { name: "Open foundation check" }));

  expect(screen).toHavePathname("/verify");
  expect(screen.getByText("Navigation is working.")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("link", { name: "Return home" }));

  expect(screen).toHavePathname("/");
  expect(screen.getByText("Killit is running.")).toBeOnTheScreen();
});

it("opens the verification screen directly with the application providers", async () => {
  await renderRouter(routes, { initialUrl: "/verify" });

  expect(screen).toHavePathname("/verify");
  expect(screen.getByText("Navigation is working.")).toBeOnTheScreen();
});
