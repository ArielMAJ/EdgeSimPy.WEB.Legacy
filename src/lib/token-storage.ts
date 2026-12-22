import * as SecureStore from "expo-secure-store";

const KEY = "edgesimpy.session";

/** Phones: the system's protected storage. The web has its own file. */
export const tokenStorage = {
  read: () => SecureStore.getItemAsync(KEY),
  save: (token: string) => SecureStore.setItemAsync(KEY, token),
  clear: () => SecureStore.deleteItemAsync(KEY),
};
