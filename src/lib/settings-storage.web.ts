/** Browsers can refuse storage. Preferences then last until the page closes. */
export const settings = {
  read: async (key: string): Promise<string | null> =>
    localStorage.getItem(key),
  save: async (key: string, value: string): Promise<void> =>
    localStorage.setItem(key, value),
};
