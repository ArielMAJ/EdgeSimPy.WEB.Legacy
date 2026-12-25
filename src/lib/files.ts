import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { ungzip } from "pako";
import i18n from "@/i18n";
import { Platform } from "react-native";

/** Lets the user choose a file, a JSON one unless said otherwise. Returns null if they give up. */
export async function pickTextFile(
  type = ["application/json", "text/plain"]
): Promise<{
  name: string;
  text: string;
} | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type,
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
  if (!response?.ok) throw new Error(i18n.t("files.cantDownload"));
  if (new URL(url).pathname.endsWith(".gz")) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    // Some servers and browsers already decompress it on the way
    const compressed = bytes[0] === 0x1f && bytes[1] === 0x8b;
    return compressed
      ? ungzip(bytes, { toText: true })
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
  if (response?.status === 413) throw new Error(i18n.t("files.tooLarge"));
  if (!response?.ok) throw new Error(i18n.t("files.cantSave"));
}

export const byteLength = (text: string): number =>
  new TextEncoder().encode(text).length;
