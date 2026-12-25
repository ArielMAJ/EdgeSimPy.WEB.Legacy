const { readdirSync } = require("node:fs");
const { join } = require("node:path");

const PAGES = join(__dirname, "../../src/app");
const files = readdirSync(PAGES, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => `./${file}`);

/** Every page of the app, in the way that Metro gives them to Expo Router */
exports.pages = Object.assign((file) => require(join(PAGES, file)), {
  keys: () => files,
  resolve: (file) => file,
  id: "pages",
});
exports.createRoot = require("react-dom/client").createRoot;
