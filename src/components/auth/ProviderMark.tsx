import AntDesign from "@expo/vector-icons/AntDesign";
import { View } from "react-native";
import { ArtaMark } from "@/components/auth/ArtaMark";
import { Icon } from "@/components/ui";
import type { Provider } from "@/lib/providers";
import { RADIUS, useTheme } from "@/lib/theme";

/** Inside a button */
export function ProviderIcon({
  provider,
  size = 18,
}: {
  provider: Provider;
  size?: number;
}) {
  const theme = useTheme();
  if (provider === "arta") return <Icon name="log-in" />;
  return <AntDesign name={provider} size={size} color={theme.ink} />;
}

/** In a list of accounts */
export function ProviderMark({
  provider,
  size,
}: {
  provider: Provider;
  size: number;
}) {
  const theme = useTheme();
  if (provider === "arta") return <ArtaMark size={size} />;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: RADIUS.control + 3,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.sunken,
      }}
    >
      <ProviderIcon provider={provider} size={size / 2} />
    </View>
  );
}
