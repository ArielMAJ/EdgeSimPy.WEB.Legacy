import { Platform } from "react-native";
import type { Shareable } from "./api";

const FOLDERS: Record<Shareable, string> = {
  algorithm: "algorithms",
  scenario: "scenarios",
  run: "runs",
};
const SITE = "https://interface.edgesimpy.artadevs.tech";

/** Its own address, which exists even while nobody else can see it. */
export const linkTo = (kind: Shareable, id: string): string =>
  `${Platform.OS === "web" ? window.location.origin : SITE}/${FOLDERS[kind]}/${id}`;
