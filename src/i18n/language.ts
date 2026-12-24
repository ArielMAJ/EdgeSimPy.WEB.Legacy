import { getCalendars, getLocales } from "expo-localization";
import { Platform } from "react-native";
import { createPreference } from "@/lib/preference";
import { detectLanguage } from "./detect";
import i18n, { type Language, resources } from ".";

const CODES = Object.keys(resources) as Language[];

export const languagePreference = createPreference(
  "edgesimpy.language",
  ["device", ...CODES],
  "device"
);

const ofDevice = (): Language =>
  detectLanguage(CODES, getLocales(), getCalendars()[0]?.timeZone ?? null);

languagePreference.subscribe(() => {
  const chosen = languagePreference.get() ?? "device";
  const language = chosen === "device" ? ofDevice() : chosen;
  i18n.changeLanguage(language);
  // Screen readers choose the voice by it, and browsers stop offering to translate
  if (Platform.OS === "web") document.documentElement.lang = language;
});
