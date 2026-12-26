import { gzip } from "pako";
import { downloadText, uploadText } from "../src/lib/files";

const answer = (body: Uint8Array | null, status = 200) =>
  void (globalThis.fetch = (async () => {
    if (!body) throw new TypeError("Failed to fetch");
    return {
      ok: status < 300,
      status,
      text: async () => new TextDecoder().decode(body),
      arrayBuffer: async () => body,
    };
  }) as never);
const text = '{"name":"São Luís"}';
const bytes = new TextEncoder().encode(text);

it("reads a file, also one that is compressed", async () => {
  answer(bytes);
  expect(await downloadText("https://files.test/a.json?x=.gz")).toBe(text);
  answer(gzip(text));
  expect(await downloadText("https://files.test/a.json.gz?x=1")).toBe(text);
  // Some servers already decompress it on the way
  answer(bytes);
  expect(await downloadText("https://files.test/a.json.gz")).toBe(text);
});

it("says when a file can't be read or saved", async () => {
  const link = "https://files.test/a.json";
  for (const [body, status] of [[null], [bytes, 403]] as const) {
    answer(body, status);
    await expect(downloadText(link)).rejects.toThrow(
      "The file could not be downloaded."
    );
    await expect(uploadText(link, text)).rejects.toThrow(
      "The file could not be saved. Please try again."
    );
  }
  answer(bytes, 413);
  await expect(uploadText(link, text)).rejects.toThrow(
    "This scenario exceeds the maximum size."
  );
  answer(bytes);
  await expect(uploadText(link, text)).resolves.toBeUndefined();
});
