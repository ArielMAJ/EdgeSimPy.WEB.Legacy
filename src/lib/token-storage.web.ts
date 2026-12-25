const KEY = "edgesimpy.session";
const ENDED = "edgesimpy.ended";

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
    void attempt(() => {
      localStorage.setItem(KEY, token);
      localStorage.removeItem(ENDED);
    }),
  /** With why it ended, to say it even after the page loads again */
  clear: async (why?: string) =>
    void attempt(() => {
      localStorage.removeItem(KEY);
      if (why) localStorage.setItem(ENDED, why);
    }),
  /** Why the last one ended. It is only told once. */
  takeEnding: async () =>
    attempt(() => {
      const why = localStorage.getItem(ENDED);
      localStorage.removeItem(ENDED);
      return why;
    }),
};
