import * as SecureStore from "expo-secure-store";

/** Small preferences that stay on the phone. The web has its own file. */
export const settings = {
  read: (key: string): Promise<string | null> => SecureStore.getItemAsync(key),
  save: (key: string, value: string): Promise<void> =>
    SecureStore.setItemAsync(key, value),
};
