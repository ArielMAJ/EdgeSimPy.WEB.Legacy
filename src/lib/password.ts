import i18n from "@/i18n";

const RULES = [
  ["length", (text: string) => text.length >= 8],
  ["letter", (text: string) => /\p{L}/u.test(text)],
  ["number", (text: string) => /\d/.test(text)],
  ["symbol", (text: string) => /[@$!%*?&]/.test(text)],
] as const;

/** What a new password still needs. The server has the same rules. */
export const missingInPassword = (password: string): string[] =>
  RULES.filter(([, isRight]) => !isRight(password.trim())).map(([name]) =>
    i18n.t(`auth.rules.${name}`)
  );
