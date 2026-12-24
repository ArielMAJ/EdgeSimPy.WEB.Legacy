import { Platform, useColorScheme, useWindowDimensions } from "react-native";
import { createPreference } from "./preference";

const light = {
  ground: "#EDF2F6",
  surface: "#FFFFFF",
  sunken: "#F2F6F9",
  ink: "#132A3E",
  muted: "#52677A",
  line: "#C9D5DE",
  /** Around panels and between rows, quieter than `line` */
  edge: "#DCE5EC",
  action: "#132A3E",
  onAction: "#FFFFFF",
  /** The one thing to do on a page, and what is chosen */
  accent: "#1F6FD1",
  onAccent: "#FFFFFF",
  accentSoft: "#E4EEFA",
  onTime: "#1F6FD1",
  late: "#D4500F",
  waiting: "#8496A5",
  highlight: "#F2B705",
  danger: "#B3261E",
};

const dark: typeof light = {
  ground: "#0D1924",
  surface: "#162736",
  sunken: "#11202D",
  ink: "#E8F0F6",
  muted: "#A2B4C2",
  line: "#2F475A",
  edge: "#223748",
  action: "#E8F0F6",
  onAction: "#132A3E",
  accent: "#5B9DEB",
  onAccent: "#0D1924",
  accentSoft: "#1C3853",
  onTime: "#4A90E2",
  late: "#E0662A",
  waiting: "#7F93A3",
  highlight: "#F2B705",
  danger: "#FF8A80",
};

export type Theme = typeof light;

export type Mode = "light" | "dark";

export const themePreference = createPreference(
  "edgesimpy.theme",
  ["device", "light", "dark"],
  "device"
);

/** How long the colours take to change. The rest of it is in public/index.html */
const CHANGE_MS = 400;

// Before anything else hears of it, so that no colour changes at once
if (Platform.OS === "web") {
  let timer: ReturnType<typeof setTimeout>;
  themePreference.subscribe(() => {
    const { classList } = document.documentElement;
    classList.add("changing");
    clearTimeout(timer);
    timer = setTimeout(() => classList.remove("changing"), CHANGE_MS + 50);
  });
}

export function useMode(): Mode {
  const ofDevice = useColorScheme() === "dark" ? "dark" : "light";
  const chosen = themePreference.use() ?? "device";
  return chosen === "device" ? ofDevice : chosen;
}

export const useTheme = (): Theme => (useMode() === "dark" ? dark : light);

/** What the browser draws on its own, such as scroll bars and the first moment. */
export function paintBrowser(mode: Mode): void {
  if (Platform.OS !== "web") return;
  // The first moment, before this runs, is in public/index.html
  document.documentElement.dataset.mode = mode;
  document.documentElement.style.colorScheme = mode;
  document.body.style.backgroundColor = (mode === "dark" ? dark : light).ground;
}

export const WIDE = 900;
export const useIsWide = (): boolean => useWindowDimensions().width >= WIDE;

/** Height of buttons and fields: fingers need more than a mouse. */
export const useControlHeight = (): number => (useIsWide() ? 36 : 44);

export const RADIUS = { control: 9, panel: 14 };

export const font = {
  regular: "SchibstedGrotesk_400Regular",
  medium: "SchibstedGrotesk_500Medium",
  bold: "SchibstedGrotesk_700Bold",
};
