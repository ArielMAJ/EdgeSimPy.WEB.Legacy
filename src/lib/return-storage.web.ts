const KEY = "edgesimpy.return";
const attempt = <T>(action: () => T): T | null => {
  try {
    return action();
  } catch {
    return null;
  }
};

/** Of each tab, as they can be in different pages */
export const returnStorage = {
  read: () => attempt(() => sessionStorage.getItem(KEY)),
  save: (text: string) => void attempt(() => sessionStorage.setItem(KEY, text)),
  clear: () => void attempt(() => sessionStorage.removeItem(KEY)),
};
