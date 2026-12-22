import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { ungzip } from "pako";
import { Platform } from "react-native";

/** Lets the user choose a JSON file. Returns null if they give up. */
export async function pickTextFile(): Promise<{
  name: string;
  text: string;
} | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ["application/json", "text/plain"],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const [asset] = result.assets;
  const text = asset.file
    ? await asset.file.text()
    : await new File(asset.uri).text();
  return { name: asset.name, text };
}

/** Downloads the file on the web and opens the share sheet on phones. */
export async function saveTextFile(name: string, text: string): Promise<void> {
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(
      new Blob([text], { type: "application/json" })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: "application/json" });
}

export async function downloadText(url: string): Promise<string> {
  const response = await fetch(url).catch(() => null);
  if (!response?.ok) throw new Error("The file could not be downloaded.");
  if (new URL(url).pathname.endsWith(".gz")) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    // Some servers and browsers already decompress it on the way
    const compressed = bytes[0] === 0x1f && bytes[1] === 0x8b;
    return compressed
      ? ungzip(bytes, { to: "string" })
      : new TextDecoder().decode(bytes);
  }
  return response.text();
}

export async function uploadText(url: string, text: string): Promise<void> {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: text,
  }).catch(() => null);
  if (response?.status === 413) throw new Error("This scenario is too large.");
  if (!response?.ok) throw new Error("The file could not be saved. Try again.");
}

export const byteLength = (text: string): number =>
  new TextEncoder().encode(text).length;
