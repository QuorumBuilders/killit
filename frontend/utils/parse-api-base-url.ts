import { z } from "zod";

const apiBaseUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((value) => /^https?:\/\//i.test(value));

export function parseApiBaseUrl(value: string | undefined): string | undefined {
  const result = apiBaseUrlSchema.safeParse(value);

  return result.success ? result.data : undefined;
}
