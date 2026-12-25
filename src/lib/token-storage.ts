import * as SecureStore from "expo-secure-store";

const KEY = "edgesimpy.session";
const ENDED = "edgesimpy.ended";

/** Phones: the system's protected storage. The web has its own file. */
export const tokenStorage = {
  read: () => SecureStore.getItemAsync(KEY),
  save: async (token: string) => {
    await SecureStore.setItemAsync(KEY, token);
    await SecureStore.deleteItemAsync(ENDED);
  },
  /** With why it ended, to say it even after the app opens again */
  clear: async (why?: string) => {
    await SecureStore.deleteItemAsync(KEY);
    if (why) await SecureStore.setItemAsync(ENDED, why);
  },
  /** Why the last one ended. It is only told once. */
  takeEnding: async () => {
    const why = await SecureStore.getItemAsync(ENDED);
    if (why) await SecureStore.deleteItemAsync(ENDED);
    return why;
  },
};
