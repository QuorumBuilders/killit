import { AxiosError, CanceledError, type AxiosAdapter } from "axios";

import { apiClient } from "@/services/api-client";

const originalAdapter = apiClient.defaults.adapter;
const originalBaseUrl = apiClient.defaults.baseURL;
const adapter: jest.MockedFunction<AxiosAdapter> = jest.fn();

beforeEach(() => {
  adapter.mockReset();
  apiClient.defaults.adapter = adapter;
  apiClient.defaults.baseURL = "https://api.example.com/api/";
});

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  apiClient.defaults.baseURL = originalBaseUrl;
});

it("sends requests through the configured client and preserves response data", async () => {
  adapter.mockImplementation(async (config) => ({
    data: { value: "ok" },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  }));

  const response = await apiClient.get<{ value: string }>("/resource");

  expect(response.data).toEqual({ value: "ok" });
  expect(adapter).toHaveBeenCalledWith(
    expect.objectContaining({
      baseURL: "https://api.example.com/api/",
      timeout: 15_000,
    }),
  );
});

it("rejects an unconfigured API request before it reaches the network", async () => {
  apiClient.defaults.baseURL = undefined;

  await expect(apiClient.get("/resource")).rejects.toMatchObject({
    name: "ApiError",
    message: expect.stringContaining("EXPO_PUBLIC_API_BASE_URL"),
  });
  expect(adapter).not.toHaveBeenCalled();
});

it("handles an unavailable backend as a rejected request", async () => {
  adapter.mockRejectedValue(new AxiosError("Network Error", "ERR_NETWORK"));

  await expect(apiClient.get("/resource")).rejects.toMatchObject({
    name: "ApiError",
    message: "Cannot reach the server. Check your connection and try again.",
  });
});

it("provides a consistent timeout error", async () => {
  adapter.mockRejectedValue(new AxiosError("timeout", "ECONNABORTED"));

  await expect(apiClient.get("/resource")).rejects.toMatchObject({
    name: "ApiError",
    message: "The request timed out. Please try again.",
  });
});

it("preserves the status of HTTP failures", async () => {
  adapter.mockImplementation(async (config) => {
    throw new AxiosError("Server error", "ERR_BAD_RESPONSE", config, undefined, {
      data: {},
      status: 503,
      statusText: "Service Unavailable",
      headers: {},
      config,
    });
  });

  await expect(apiClient.get("/resource")).rejects.toMatchObject({
    name: "ApiError",
    status: 503,
    message: "The server returned an error (503).",
  });
});

it("preserves request cancellation", async () => {
  const cancellation = new CanceledError("Canceled");
  adapter.mockRejectedValue(cancellation);

  await expect(apiClient.get("/resource")).rejects.toBe(cancellation);
});
