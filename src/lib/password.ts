const RULES = [
  ["length", (text: string) => text.length >= 8],
  ["letter", (text: string) => /\p{L}/u.test(text)],
  ["number", (text: string) => /\d/.test(text)],
  ["symbol", (text: string) => /[^\p{L}\p{N}\s]/u.test(text)],
] as const;

/** What a new password needs, and what this one has. The server has the same rules. */
export const checkPassword = (password: string) =>
  RULES.map(([name, isRight]) => ({ name, done: isRight(password.trim()) }));

export const isGoodPassword = (password: string): boolean =>
  checkPassword(password).every(({ done }) => done);
