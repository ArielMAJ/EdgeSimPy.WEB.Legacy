import type { Mode } from "@/lib/theme";

/**
 * How each company wants its button. Google checks it before approving the app, and Apple
 * before publishing it.
 * https://developers.google.com/identity/branding-guidelines
 * https://developer.apple.com/design/human-interface-guidelines/sign-in-with-apple
 */
export const BRANDS = {
  google: {
    light: { fill: "#FFFFFF", line: "#747775", ink: "#1F1F1F" },
    dark: { fill: "#131314", line: "#8E918F", ink: "#E3E3E3" },
  },
  // Only black and white, and never black over something dark
  apple: {
    light: { fill: "#FFFFFF", line: "#000000", ink: "#000000" },
    dark: { fill: "#FFFFFF", line: "#FFFFFF", ink: "#000000" },
  },
} satisfies Record<string, Record<Mode, object>>;

/** The size of its file. It can't be another color or proportion */
export const GOOGLE_LOGO = 18;
