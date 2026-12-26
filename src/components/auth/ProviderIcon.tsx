import AntDesign from "@expo/vector-icons/AntDesign";
import { Image } from "react-native";
import { Icon } from "@/components/ui";
import { BRANDS, GOOGLE_LOGO } from "@/lib/brands";
import type { Provider } from "@/lib/providers";
import { useMode } from "@/lib/theme";

/** Google always has its own colors, and Apple is only black or white. */
export function ProviderIcon({ provider }: { provider: Provider }) {
  const mode = useMode();
  if (provider === "arta") return <Icon name="log-in" />;
  if (provider === "apple") {
    return <AntDesign name="apple" size={18} color={BRANDS.apple[mode].ink} />;
  }
  return (
    <Image
      aria-hidden
      source={require("../../../assets/google/logo.png")}
      style={{ width: GOOGLE_LOGO, height: GOOGLE_LOGO }}
    />
  );
}
