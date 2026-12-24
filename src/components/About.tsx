import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";
import { APP_NAME, AUTHOR, SIMULATOR } from "@/lib/about";
import { Button, IconName, Row, Text } from "./ui";

/** Who made this app, and the simulator it uses. */
export function AboutThisApp() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 12 }}>
      <Text>{t("about.app", { app: APP_NAME, author: AUTHOR.name })}</Text>
      <Row wrap>
        <Open icon="user" label={t("about.portfolio")} url={AUTHOR.portfolio} />
        <Open icon="github" label="GitHub" url={AUTHOR.github} />
        <Open icon="linkedin" label="LinkedIn" url={AUTHOR.linkedin} />
        <Open icon="code" label={t("about.code")} url={AUTHOR.code} />
      </Row>
    </View>
  );
}

export function AboutTheSimulator() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 12 }}>
      <Text>
        {t("about.simulatorText", {
          app: APP_NAME,
          authors: t("about.authors"),
        })}
      </Text>
      <View style={{ gap: 2 }}>
        <Text kind="strong">{SIMULATOR.paperTitle}</Text>
        <Text tone="muted">
          {t("about.authors")}. {SIMULATOR.publishedIn}.
        </Text>
      </View>
      <Text>{t("about.cite")}</Text>
      <Row wrap>
        <Open icon="file-text" label={t("about.paper")} url={SIMULATOR.paper} />
        <Open
          icon="github"
          label={t("about.simulatorCode")}
          url={SIMULATOR.code}
        />
      </Row>
    </View>
  );
}

const Open = (props: { icon: IconName; label: string; url: string }) => (
  <Button
    icon={props.icon}
    label={props.label}
    onPress={() => Linking.openURL(props.url)}
  />
);
