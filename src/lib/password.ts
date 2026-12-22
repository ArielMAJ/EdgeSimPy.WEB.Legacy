const RULES: [isRight: (password: string) => boolean, name: string][] = [
  [(text) => text.length >= 8, "8 characters"],
  [(text) => /\p{L}/u.test(text), "a letter"],
  [(text) => /\d/.test(text), "a number"],
  [(text) => /[@$!%*?&]/.test(text), "one of @$!%*?&"],
];

/** What a new password still needs. The server has the same rules. */
export const missingInPassword = (password: string): string[] =>
  RULES.filter(([isRight]) => !isRight(password.trim())).map(
    ([, name]) => name
  );
