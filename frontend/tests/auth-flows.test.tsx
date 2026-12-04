import { act, fireEvent, waitFor } from "@testing-library/react-native";
import { AxiosError } from "axios";
import { renderRouter, screen } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";

import colors from "@/constants/theme-colors.json";
import { httpFixture, jwt } from "./auth-fixtures";
import { routes } from "./routes";

jest.setTimeout(30_000);

const http = httpFixture();
const email = "student@example.edu";
const password = "practice notes 17";
const url = "https://example.test/api/v1/auth/";
const fill = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const link = (name: string) => screen.getByRole("link", { name });
beforeEach(() => jest.clearAllMocks());

it.each(["light", "dark"] as const)("shows a themed spinner and prevents a duplicate submission in %s mode", async (mode) => {
  await renderRouter(routes, { initialUrl: "/password-reset" });
  await fireEvent.press(screen.getByRole("radio", { name: mode }));
  await fill("Email", email);
  let release!: () => void;
  http.reply({}, "Sent", new Promise<void>((done) => { release = done; }));
  await fireEvent.press(button("Send reset code"));
  try {
    await waitFor(() => expect(button("Send reset code")).toBeDisabled());
    expect(screen.getByLabelText("Email")).toHaveProp("editable", false);
    expect(screen.getByLabelText("Submitting")).toHaveProp("color", colors[mode]["muted-foreground"]);
    await fireEvent.press(button("Send reset code"));
    expect(http.adapter).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => { release(); });
  }
  await waitFor(() => expect(screen).toHavePathname("/password-reset/confirm"));
});

it("guards a direct student route, validates login, shows errors and stores only the returned pair", async () => {
  await renderRouter(routes, { initialUrl: "/student" });
  expect(screen).toHavePathname("/login");
  expect(button("Continue with Google")).toBeDisabled();
  await fireEvent.press(button("Log in"));
  expect(screen.getByText(/Enter a valid email/)).toBeOnTheScreen();
  expect(http.adapter).not.toHaveBeenCalled();
  await fill("Email", ` ${email} `);
  await fill("Password", password);
  await fireEvent.press(button("Show password"));
  expect(screen.getByLabelText("Password")).toHaveProp("secureTextEntry", false);
  await fireEvent.press(button("Hide password"));
  expect(screen.getByLabelText("Password")).toHaveProp("secureTextEntry", true);
  http.fail(403, "Verify your email before logging in.");
  await fireEvent.press(button("Log in"));
  expect(screen.getByText(/Verify your email before/)).toBeOnTheScreen();
  http.adapter.mockRejectedValueOnce(new AxiosError("offline", "ERR_NETWORK"));
  await fireEvent.press(button("Log in"));
  expect(screen.getByText(/Check your connection/)).toBeOnTheScreen();
  const pair = { access: jwt(900), refresh: jwt(3600) };
  http.reply(pair);
  await fireEvent.press(button("Log in"));
  expect(screen).toHavePathname("/home");
  expect(http.posts()[0]).toEqual(["post", `${url}login/`, { email, password }]);
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith("killit.student.session", JSON.stringify(pair), expect.any(Object));
  http.reply();
  await fireEvent.press(button("Menu"));
  await fireEvent.press(button("Logout"));
  expect(screen).toHavePathname("/login");
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith("killit.student.session");
});

it("registers without a role, verifies the code after an expired code and never signs in", async () => {
  await renderRouter(routes, { initialUrl: "/" });
  await fireEvent.press(link("Create a student account"));
  expect(button("Continue with Google")).toBeDisabled();
  await fill("First name", " Ada "); await fill("Last name", "Bello"); await fill("Email", email);
  await fill("Password", password); await fill("Confirm password", "mismatch");
  await fireEvent.press(button("Create account"));
  expect(screen.getByText(/passwords do not match/)).toBeOnTheScreen();
  expect(http.adapter).not.toHaveBeenCalled();
  await fill("Confirm password", password);
  http.reply({ verification_required: true });
  await fireEvent.press(button("Create account"));
  expect(screen).toHavePathname("/verify-email");
  expect(screen.getByLabelText("Email")).toHaveDisplayValue(email);
  expect(button(/Resend in/)).toBeDisabled();
  expect(http.posts()[0]).toEqual(["post", `${url}register/`, { email, first_name: "Ada", last_name: "Bello", password, password_confirmation: password }]);
  await fill("Verification code", "12"); await fireEvent.press(button("Verify email"));
  expect(screen.getByText(/Enter the six-digit code\./)).toBeOnTheScreen();
  await fill("Verification code", "012345");
  http.fail(400, "Invalid request.", { otp: ["The code is invalid, expired, or no longer usable."] });
  await fireEvent.press(button("Verify email"));
  expect(screen.getByText(/invalid, expired/)).toBeOnTheScreen();
  http.reply(); await fill("Verification code", "001234"); await fireEvent.press(button("Verify email"));
  expect(http.posts().at(-1)).toEqual(["post", `${url}verify-email/`, { email, otp: "001234" }]);
  expect(screen).toHavePathname("/login");
  expect(screen.getByText(/Email verified\./)).toBeOnTheScreen();
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
});

it("honors Retry-After, reenables resend, and preserves its new cooldown across navigation", async () => {
  await renderRouter(routes, { initialUrl: "/verify-email" });
  await fill("Email", email);
  http.fail(429, "Please wait.", {}, { "retry-after": "2" });
  await fireEvent.press(button("Resend code"));
  expect(button(/Resend in/)).toBeDisabled();
  await waitFor(() => expect(button("Resend code")).toBeEnabled(), { timeout: 5000 });
  http.reply({}, "If verification is pending, a code will be sent.");
  await fireEvent.press(button("Resend code"));
  expect(screen.getByText(/If verification is pending/)).toBeOnTheScreen();
  expect(http.posts()[1]).toEqual(["post", `${url}resend-verification/`, { email }]);
  await fireEvent.press(link("Back to login")); await fireEvent.press(link("Verify my email"));
  expect(button(/Resend in/)).toBeDisabled();
}, 15000);

it("submits both reset steps, validates confirmation and does not authenticate", async () => {
  await renderRouter(routes, { initialUrl: "/login" });
  await fireEvent.press(link("Forgot password?")); await fill("Email", email);
  http.reply(); await fireEvent.press(button("Send reset code"));
  expect(screen).toHavePathname("/password-reset/confirm");
  await fill("Reset code", "021034"); await fill("New password", password); await fill("Confirm new password", "short");
  await fireEvent.press(button("Reset password"));
  expect(screen.getByText(/passwords do not match/)).toBeOnTheScreen();
  await fill("Confirm new password", password);
  http.reply(); await fireEvent.press(button("Reset password"));
  expect(screen.getByText(/Log in with your new password/)).toBeOnTheScreen();
  expect(http.posts()).toEqual([
    ["post", `${url}password-reset/request/`, { email }],
    ["post", `${url}password-reset/confirm/`, { email, otp: "021034", new_password: password, password_confirmation: password }],
  ]);
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
});
