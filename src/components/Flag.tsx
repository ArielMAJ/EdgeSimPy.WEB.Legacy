import BR from "country-flag-icons/string/3x2/BR";
import ES from "country-flag-icons/string/3x2/ES";
import US from "country-flag-icons/string/3x2/US";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import type { Language } from "@/i18n";
import { useTheme } from "@/lib/theme";

/** Drawings and not emojis, which Windows shows as two letters. */
const FLAGS: Record<Language, string> = { en: US, "pt-BR": BR, es: ES };

/** Goes beside the name of the language, which is what screen readers say. */
export function Flag({ of }: { of: Language }) {
  const theme = useTheme();
  return (
    <View
      aria-hidden
      testID={`flag-${of}`}
      style={{
        borderRadius: 3,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: theme.line,
      }}
    >
      <SvgXml xml={FLAGS[of]} width={21} height={14} />
    </View>
  );
}
