import { act, fireEvent, waitFor, within } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter, screen } from "expo-router/testing-library";

import { httpFixture, jwt, savedSession } from "./auth-fixtures";
import { routes } from "./routes";

const http = httpFixture();
const bottomDestinations = ["Home", "Practice", "PLAY!T", "Courses", "Resources"];
const button = (name: string) => screen.getByRole("button", { name });
const link = (name: string) => screen.getByRole("link", { name });
const profile = { id: "ada", email: "ada@example.edu", first_name: "Ada", last_name: "Bello", role: "student", is_email_verified: true };

it("keeps exactly five ordered mobile links and the active state in sync with the route", async () => {
  savedSession();
  await renderRouter(routes, { initialUrl: "/practice" });
  expect(within(screen.getByLabelText("Main navigation")).getAllByRole("link")).toHaveLength(5);
  expect(within(screen.getByLabelText("Main navigation")).getAllByText(/^(Home|Practice|PLAY!T|Courses|Resources)$/).map((item) => item.props.children))
    .toEqual(bottomDestinations);
  expect(screen.getByRole("link", { name: "Practice", selected: true })).toBeOnTheScreen();
  for (const name of bottomDestinations) {
    await fireEvent.press(link(name));
    expect(screen.getByRole("link", { name, selected: true })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Institution: FUTA" })).toBeNull();
  }
  await fireEvent.press(button("Menu"));
  const menu = within(screen.getByLabelText("More destinations"));
  expect(menu.getAllByText(/^(History|Settings|Profile|Logout)$/).map((item) => item.props.children))
    .toEqual(["History", "Settings", "Profile", "Logout"]);
  await fireEvent.press(menu.getByRole("link", { name: "History" }));
  expect(screen).toHavePathname("/history");
  expect(screen.queryByLabelText("More destinations")).toBeNull();
  await fireEvent.press(button("Menu"));
  expect(screen.getByRole("link", { name: "History", selected: true })).toBeOnTheScreen();
  const institution = button("Institution: FUTA");
  await fireEvent.press(institution);
  expect(screen.getByText("Federal University of Technology, Akure")).toBeOnTheScreen();
  expect(screen.queryByText(/JAMB/i)).toBeNull();
  expect(screen.getByLabelText("More destinations")).toBeOnTheScreen();
  await fireEvent.press(button("Close menu"));
  expect(screen.queryByRole("button", { name: "Institution: FUTA" })).toBeNull();
  expect(screen.queryByLabelText("More destinations")).toBeNull();
  expect(http.adapter).not.toHaveBeenCalled();
});

it("guards protected deep links and leaves verification and reset available with an active session", async () => {
  await renderRouter(routes, { initialUrl: "/profile" });
  expect(screen).toHavePathname("/login");
  expect(http.adapter).not.toHaveBeenCalled();
  await screen.unmount();

  savedSession();
  await renderRouter(routes, { initialUrl: "/register" });
  expect(screen).toHavePathname("/home");
  await act(() => router.navigate("/login"));
  expect(screen).toHavePathname("/home");
  for (const path of ["/verify-email", "/password-reset", "/password-reset/confirm"] as const) {
    await act(() => router.navigate(path));
    expect(screen).toHavePathname(path);
  }
});

it("refreshes and retries a rejected profile request, then edits names without sending protected fields", async () => {
  const old = savedSession();
  const next = { access: jwt(1000), refresh: jwt(3700) };
  http.fail(401, "Expired");
  http.reply(next);
  http.reply(profile);
  await renderRouter(routes, { initialUrl: "/profile" });
  await screen.findByText(profile.email);
  expect(button("Save changes")).toBeDisabled();
  expect(http.adapter.mock.calls[0][0].headers.get("Authorization")).toBe(`Bearer ${old.access}`);
  expect(http.adapter.mock.calls[2][0].headers.get("Authorization")).toBe(`Bearer ${next.access}`);
  await fireEvent.changeText(screen.getByLabelText("First name"), "  Adaeze  ");
  http.fail(400, "Invalid name", { first_name: ["Enter a different name."] });
  await fireEvent.press(button("Save changes"));
  expect(await screen.findByText(/Enter a different name/)).toBeOnTheScreen();
  expect(screen.queryByText(/Profile updated/)).toBeNull();
  http.reply({ ...profile, first_name: "Adaeze" });
  await fireEvent.press(button("Save changes"));
  expect(await screen.findByText(/Profile updated/)).toBeOnTheScreen();
  expect(screen.getByLabelText("First name")).toHaveProp("value", "Adaeze");
  expect(button("Save changes")).toBeDisabled();
  const [update] = http.adapter.mock.calls[4];
  expect(update.method).toBe("patch");
  expect(update.url).toBe("v1/auth/me/");
  expect(JSON.parse(update.data)).toEqual({ first_name: "Adaeze", last_name: "Bello" });
});

it("clears an invalid session and redirects after failed refresh", async () => {
  savedSession();
  http.fail(401, "Rejected access");
  http.fail(401, "Invalid or expired refresh token.");
  await renderRouter(routes, { initialUrl: "/profile" });
  await waitFor(() => expect(screen).toHavePathname("/login"));
  expect(screen.getByText(/Invalid or expired refresh token/)).toBeOnTheScreen();
  expect(screen.queryByTestId("app-shell")).toBeNull();
  expect(http.adapter).toHaveBeenCalledTimes(2);
});

it("fetches account data afresh after logout and signing in as another student", async () => {
  savedSession();
  http.reply(profile);
  await renderRouter(routes, { initialUrl: "/profile" });
  await screen.findByText(profile.email);
  await fireEvent.press(button("Menu"));
  http.reply();
  await fireEvent.press(button("Logout"));
  expect(screen).toHavePathname("/login");

  const second = { ...profile, id: "tunde", email: "tunde@example.edu", first_name: "Tunde" };
  await fireEvent.changeText(screen.getByLabelText("Email"), second.email);
  await fireEvent.changeText(screen.getByLabelText("Password"), "my next password");
  http.reply({ access: jwt(1200), refresh: jwt(3800) });
  await fireEvent.press(button("Log in"));
  expect(screen).toHavePathname("/home");
  await fireEvent.press(button("Menu"));
  expect(button("Institution: FUTA")).toBeOnTheScreen();
  http.reply(second);
  await fireEvent.press(link("Profile"));
  expect(await screen.findByText(second.email)).toBeOnTheScreen();
  expect(screen.queryByText(profile.email)).toBeNull();
});
