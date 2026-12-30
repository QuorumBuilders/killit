import { fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";

import { savedSession } from "./auth-fixtures";
import { routes } from "./routes";

it("renders offline, navigates to the verification screen and returns home", async () => {
  savedSession();
  await renderRouter(routes, { initialUrl: "/foundation" });

  expect(screen.getByText("Killit is running.")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("link", { name: "Open foundation check" }));

  expect(screen).toHavePathname("/verify");
  expect(screen.getByText("Navigation is working.")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("link", { name: "Return home" }));

  expect(screen).toHavePathname("/foundation");
  expect(screen.getByText("Killit is running.")).toBeOnTheScreen();
});

it("opens the verification screen directly with the application providers", async () => {
  savedSession();
  await renderRouter(routes, { initialUrl: "/verify" });

  expect(screen).toHavePathname("/verify");
  expect(screen.getByText("Navigation is working.")).toBeOnTheScreen();
});
