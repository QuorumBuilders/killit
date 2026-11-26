import { parseApiBaseUrl } from "@/utils/parse-api-base-url";

export const apiBaseUrl = parseApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL);
