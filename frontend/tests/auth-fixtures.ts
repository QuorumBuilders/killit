import { AxiosError, type AxiosAdapter } from "axios";
import * as SecureStore from "expo-secure-store";
import { apiClient } from "@/services/api-client";

export function jwt(seconds: number) {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds })).toString("base64url");
  return `header.${payload}.signature`;
}

export function savedSession(access = jwt(900), refresh = jwt(3600)) {
  const pair = { access, refresh };
  jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(JSON.stringify(pair));
  return pair;
}

export function httpFixture() {
  const original = { adapter: apiClient.defaults.adapter, baseURL: apiClient.defaults.baseURL };
  const adapter: jest.MockedFunction<AxiosAdapter> = jest.fn();
  beforeEach(() => {
    adapter.mockReset();
    Object.assign(apiClient.defaults, { adapter, baseURL: "https://example.test/api/" });
  });
  afterEach(() => { Object.assign(apiClient.defaults, original); });
  return {
    adapter,
    reply(data: object = {}, message = "OK", gate?: Promise<void>) {
      adapter.mockImplementationOnce(async (config) => {
        await gate;
        return { data: { success: true, message, data }, status: 200, statusText: "OK", headers: {}, config };
      });
    },
    fail(status: number, message: string, errors = {}, headers = {}) {
      adapter.mockImplementationOnce(async (config) => {
        throw new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, {
          data: { success: false, message, errors }, status, statusText: "Error", headers, config,
        });
      });
    },
    posts: () => adapter.mock.calls.map(([config]) => [config.method, apiClient.getUri(config), JSON.parse(config.data)]),
  };
}
