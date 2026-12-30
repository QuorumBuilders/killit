import axios from "axios";

import { apiBaseUrl } from "@/constants/environment";
import { ApiError, httpError } from "@/services/api-error";

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15_000,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  if (!config.baseURL) {
    throw new ApiError(
      "Configure EXPO_PUBLIC_API_BASE_URL with a valid HTTP(S) URL before making API requests.",
    );
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof ApiError || axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (axios.isAxiosError(error)) {
      if (error.response) {
        const { status, data, headers } = error.response;
        return Promise.reject(httpError(status, data, headers["retry-after"]));
      }
      const message = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"
          ? "The request timed out. Please try again."
          : "Cannot reach the server. Check your connection and try again.";

      return Promise.reject(new ApiError(message));
    }

    return Promise.reject(new ApiError("An unexpected API error occurred."));
  },
);
