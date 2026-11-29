import * as SecureStore from "expo-secure-store";

import { tokenPairSchema, type TokenStorage } from "./tokens";

const key = "killit.student.session";
export const tokenStorage: TokenStorage = {
  async read() {
    const value = await SecureStore.getItemAsync(key);
    return value === null ? null : tokenPairSchema.parse(JSON.parse(value));
  },
  write: (pair) => SecureStore.setItemAsync(key, JSON.stringify(pair), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  }),
  clear: () => SecureStore.deleteItemAsync(key),
};
