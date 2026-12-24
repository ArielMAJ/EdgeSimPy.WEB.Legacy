import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AboutThisApp, AboutTheSimulator } from "@/components/About";
import { Panel, Screen, Text } from "@/components/ui";
import { APP_NAME } from "@/lib/about";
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
          <Text kind="heading">{APP_NAME}</Text>
          <AboutThisApp />
        </Panel>
        <Panel style={panel}>
          <Text kind="heading">{t("about.simulator")}</Text>
          <AboutTheSimulator />
        </Panel>
      </View>
    </Screen>
  );
}
