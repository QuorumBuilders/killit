import { authApi } from "@/features/auth/api";
import { createSession } from "@/features/auth/session";
import { tokenStorage as webStorage } from "@/features/auth/token-storage.web";
import type { TokenPair } from "@/features/auth/tokens";
import { httpFixture, jwt } from "./auth-fixtures";

const http = httpFixture();
function setup(initial: TokenPair | null = null) {
  const storage = { read: jest.fn(async () => initial), write: jest.fn(async (_pair: TokenPair) => {}), clear: jest.fn(async () => {}) };
  const publish = jest.fn();
  return { session: createSession(storage, publish), storage, publish };
}

it("rotates an expired access token only once and revokes the rotated refresh token on logout", async () => {
  const previous = { access: jwt(-5), refresh: jwt(100) };
  const next = { access: jwt(900), refresh: jwt(3600) };
  const { session, publish, storage } = setup(previous);
  http.reply(next);
  http.reply();
  const [, first, second] = await Promise.all([session.restore(), session.getAccessToken(), session.getAccessToken()]);
  expect([first, second]).toEqual([next.access, next.access]);
  expect(storage.write).toHaveBeenCalledWith(next);
  await session.signOut();
  expect(await session.getAccessToken()).toBeNull();
  expect(storage.clear).toHaveBeenCalledTimes(1);
  expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ status: "guest" }));
  expect(http.posts()).toEqual([
    ["post", "https://example.test/api/v1/auth/token/refresh/", { refresh: previous.refresh }],
    ["post", "https://example.test/api/v1/auth/logout/", { refresh: next.refresh }],
  ]);
});

it("clears a revoked refresh token without authenticating or repeatedly trying it", async () => {
  const { session, publish, storage } = setup({ access: jwt(-5), refresh: jwt(120) });
  http.fail(401, "Invalid or expired refresh token.");
  await session.restore();
  expect(await session.getAccessToken()).toBeNull();
  expect(storage.clear).toHaveBeenCalled();
  expect(publish).toHaveBeenCalledWith({ status: "guest", notice: "Invalid or expired refresh token." });
});

it("restores an unexpired native pair without a network call and drops an expired pair", async () => {
  const pair = { access: jwt(60), refresh: jwt(3600) };
  const current = setup(pair);
  await current.session.restore();
  expect(current.publish).toHaveBeenCalledWith({ status: "student", deadline: expect.any(Number), sessionId: 1 });
  expect(await current.session.getAccessToken()).toEqual(pair.access);
  const expired = setup({ access: jwt(-10), refresh: jwt(-5) });
  await expired.session.restore();
  expect(expired.storage.clear).toHaveBeenCalled();
  expect(await expired.session.getAccessToken()).toBeNull();
  expect(http.adapter).not.toHaveBeenCalled();
});

it("refreshes a rejected access token only once and never gives a replaced session the new account's token", async () => {
  const previous = { access: jwt(60), refresh: jwt(1800) };
  const next = { access: jwt(900), refresh: jwt(3600) };
  const { session, publish } = setup();
  await session.signIn(previous);
  http.reply(next);
  const scope = { sessionId: 1, rejectedToken: previous.access };
  expect(await Promise.all([session.getAccessToken(scope), session.getAccessToken(scope)])).toEqual([next.access, next.access]);
  expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ sessionId: 1 }));
  expect(http.adapter).toHaveBeenCalledTimes(1);

  await session.signIn({ access: jwt(600), refresh: jwt(2400) });
  expect(await session.getAccessToken(scope)).toBeNull();
  expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ sessionId: 2 }));
  expect(http.adapter).toHaveBeenCalledTimes(1);
});

it("does not authenticate on a malformed response or secure-storage failure", async () => {
  http.reply({ access: "partial" });
  await expect(authApi.login({ email: "student@example.edu", password: "test" })).rejects.toThrow("incomplete response");
  const { session, storage, publish } = setup();
  storage.write.mockRejectedValueOnce(new Error("locked"));
  await expect(session.signIn({ access: jwt(10), refresh: jwt(120) })).rejects.toThrow("securely");
  expect(publish).not.toHaveBeenCalled();
  expect(await session.getAccessToken()).toBeNull();
});

it("keeps a browser login only in the active session and still signs out locally on network failure", async () => {
  const publish = jest.fn();
  const session = createSession(webStorage, publish);
  const pair = { access: jwt(60), refresh: jwt(120) };
  await session.signIn(pair);
  expect(await session.getAccessToken()).toBe(pair.access);
  const restart = createSession(webStorage, jest.fn());
  await restart.restore();
  expect(await restart.getAccessToken()).toBeNull();
  http.fail(503, "Unavailable");
  await session.signOut();
  expect(publish).toHaveBeenLastCalledWith({ status: "guest", notice: expect.stringContaining("could not be confirmed") });
});
