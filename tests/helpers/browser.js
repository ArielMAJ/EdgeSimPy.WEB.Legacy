/** What browsers have and the one of the tests doesn't */
const { deserialize, serialize } = require("node:v8");
const { webcrypto } = require("node:crypto");
const { TextDecoder, TextEncoder } = require("node:util");

globalThis.structuredClone ??= (value) => deserialize(serialize(value));
if (!globalThis.crypto?.subtle)
  Object.defineProperty(globalThis, "crypto", { value: webcrypto });
globalThis.TextEncoder ??= TextEncoder;
globalThis.TextDecoder ??= TextDecoder;
// Nothing has to move for the tests
globalThis.matchMedia = (query) => ({
  matches: query.includes("reduced-motion"),
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
});
// Nothing is drawn, and going through every rule of the page takes most of the time
globalThis.getComputedStyle = (element) => element.style;
globalThis.Element && (Element.prototype.scrollIntoView = () => {});
if (typeof Range !== "undefined") {
  // The code editor measures its letters
  Range.prototype.getClientRects = () => [];
  Range.prototype.getBoundingClientRect = () => new DOMRect();
}
globalThis.DOMRect ??= class {
  x = 0;
  y = 0;
  top = 0;
  left = 0;
  right = 0;
  bottom = 0;
  width = 0;
  height = 0;
};

// What draws the maps gives them more than browsers know, which harms nothing
const { error } = console;
console.error = (text, ...rest) => {
  if (!String(text).startsWith("Unknown event handler property"))
    error(text, ...rest);
};
