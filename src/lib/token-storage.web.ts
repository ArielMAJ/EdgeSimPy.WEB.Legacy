const KEY = "edgesimpy.session";

/** Browsers can refuse storage. The session then lasts until the page closes. */
const attempt = <T>(action: () => T): T | null => {
  try {
    return action();
  } catch {
    return null;
  }
};

export const tokenStorage = {
  read: async () => attempt(() => localStorage.getItem(KEY)),
  save: async (token: string) =>
    void attempt(() => localStorage.setItem(KEY, token)),
  clear: async () => void attempt(() => localStorage.removeItem(KEY)),
};
