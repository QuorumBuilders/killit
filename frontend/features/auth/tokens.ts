import { toByteArray } from "base64-js";
import { z } from "zod";

export const tokenPairSchema = z.object({ access: z.string().min(1), refresh: z.string().min(1) });
export type TokenPair = z.infer<typeof tokenPairSchema>;
export type TokenStorage = {
  read: () => Promise<TokenPair | null>;
  write: (pair: TokenPair) => Promise<void>;
  clear: () => Promise<void>;
};

export function expiresAt(token: string): number {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return 0;
    const payload = parts[1].padEnd(Math.ceil(parts[1].length / 4) * 4, "=");
    const { exp } = JSON.parse(String.fromCharCode(...toByteArray(payload)));
    return typeof exp === "number" && Number.isFinite(exp) ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}
