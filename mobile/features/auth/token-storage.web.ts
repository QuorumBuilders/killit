import type { TokenStorage } from "./tokens";

export const tokenStorage: TokenStorage = {
  read: async () => null,
  write: async () => {},
  clear: async () => {},
};
