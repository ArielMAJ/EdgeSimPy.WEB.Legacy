import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AboutTheAuthor, AboutThePapers } from "@/components/About";
import { Panel, Screen } from "@/components/ui";
import { useIsWide } from "@/lib/theme";

export default function About() {
  const { t } = useTranslation();
  const wide = useIsWide();
  const panel = { flex: wide ? 1 : undefined, padding: wide ? 24 : 18 };
  return (
    <Screen title={t("nav.about")}>
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "flex-start" : undefined,
          gap: 14,
        }}
      >
        <Panel style={panel}>
          <AboutTheAuthor />
        </Panel>
        <Panel style={panel}>
          <AboutThePapers />
        </Panel>
      </View>
    </Screen>
  );
}
