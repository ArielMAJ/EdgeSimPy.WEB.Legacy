/**
 * After the build, writes in the page what it may load and who it may talk to. So code
 * that gets in somehow doesn't run, and has nowhere to send what it finds.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const PAGE = new URL("../dist/index.html", import.meta.url);
const bff = process.env.EXPO_PUBLIC_BFF_URL || "http://localhost:5001";
const page = await readFile(PAGE, "utf8");

const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
  ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`
);
const policy = {
  "default-src": ["'none'"],
  // Ruff, which finds the problems of the code, is WebAssembly
  "script-src": ["'self'", "'wasm-unsafe-eval'", ...scripts],
  // React Native Web and the editor write their styles in the page
  "style-src": ["'self'", "'unsafe-inline'"],
  "font-src": ["'self'"],
  "img-src": [
    "'self'",
    "data:",
    "blob:",
    // The photos of who made the app
    "https://avatars.githubusercontent.com/u/",
  ],
  // The files go straight to the storage
  "connect-src": [
    "'self'",
    new URL(bff).origin,
    // Without the last slash it is only this address, and with it, what is inside
    "https://vercel.com/api/blob",
    "https://vercel.com/api/blob/",
    "https://*.blob.vercel-storage.com",
  ],
  "manifest-src": ["'self'"],
  "base-uri": ["'none'"],
  "form-action": ["'none'"],
};
const content = Object.entries(policy)
  .map(([name, values]) => [name, ...values].join(" "))
  .join("; ");

const start = '<meta charset="utf-8" />';
if (!page.includes(start)) throw new Error("Where is the start of the page?");
const tag = `<meta http-equiv="Content-Security-Policy" content="${content}" />`;
await writeFile(PAGE, page.replace(start, `${start}\n    ${tag}`));
console.log(content);
