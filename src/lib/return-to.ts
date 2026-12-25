import { returnStorage } from "./return-storage";

/** The page someone was in when the login ended, to go back to it. */
export const returnTo = {
  /** `account` is null when nobody was logged in, and then it is for anyone */
  save: (path: string, account: string | null) =>
    returnStorage.save(JSON.stringify({ path, account })),
  clear: returnStorage.clear,
  /** The first page, for who wasn't there */
  read: (account: string | null): string => {
    try {
      const saved = JSON.parse(returnStorage.read() ?? "null");
      const { path } = saved;
      const isTheirs = saved.account === null || saved.account === account;
      // Only pages of this app
      return isTheirs && /^\/(?![/\\])/.test(path) ? path : "/";
    } catch {
      return "/";
    }
  },
};
