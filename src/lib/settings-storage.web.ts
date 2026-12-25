/**
 * Browsers can refuse storage. Preferences then last until the page closes. What
 * public/index.html took from the address comes first, but only in this visit.
 */
export const settings = {
  read: async (key: string): Promise<string | null> =>
    sessionStorage.getItem(key) ?? localStorage.getItem(key),
  save: async (key: string, value: string): Promise<void> => {
    sessionStorage.removeItem(key);
    localStorage.setItem(key, value);
  },
};
