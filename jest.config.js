const preset = require("jest-expo/web/jest-preset");

/** Libraries that only come as modules, which the tests can't read as they are */
const MODERN = ["country-flag-icons", "pako", "@astral-sh"];

const CODE = "\\.[jt]sx?$";
const [babel, options] = preset.transform[CODE];

module.exports = {
  preset: "jest-expo/web",
  testMatch: ["<rootDir>/tests/**/*.test.{ts,tsx}"],
  setupFiles: ["<rootDir>/tests/helpers/browser.js"],
  // Many of them do a lot, in computers that are slower than ours
  testTimeout: 20_000,
  collectCoverageFrom: ["src/**/*.{ts,tsx}"],
  transform: {
    ...preset.transform,
    "\\.wasm$": "<rootDir>/tests/helpers/wasm.js",
    [CODE]: [
      babel,
      { ...options, plugins: [require.resolve("./tests/helpers/imports.js")] },
    ],
  },
  transformIgnorePatterns: preset.transformIgnorePatterns.map((pattern) =>
    pattern.replace("(?!(", `(?!(${MODERN.join("|")}|`)
  ),
  moduleNameMapper: {
    "^expo-font$": "<rootDir>/tests/helpers/fonts.js",
    "^@astral-sh/ruff-wasm-web$": "<rootDir>/tests/helpers/ruff.js",
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@react-native/assets-registry/registry$":
      "react-native-web/dist/modules/AssetRegistry",
  },
};
