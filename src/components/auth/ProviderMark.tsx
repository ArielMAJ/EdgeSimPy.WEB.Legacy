import { View } from "react-native";
import { ArtaMark } from "@/components/auth/ArtaMark";
import { ProviderIcon } from "@/components/auth/ProviderIcon";
import { BRANDS } from "@/lib/brands";
import type { Provider } from "@/lib/providers";
import { RADIUS, useMode } from "@/lib/theme";

/** In a list of accounts */
export function ProviderMark({
  provider,
  size,
}: {
  provider: Provider;
  size: number;
}) {
  const mode = useMode();
  if (provider === "arta") return <ArtaMark size={size} />;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: RADIUS.control + 3,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: BRANDS[provider][mode].line,
        backgroundColor: BRANDS[provider][mode].fill,
      }}
    >
      <ProviderIcon provider={provider} />
    </View>
  );
}
