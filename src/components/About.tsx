import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";
import { APP_NAME, AUTHOR, HELPER, IGNIS, SIMULATOR } from "@/lib/about";
import { PaperDetails } from "./Paper";
import { Avatar, Button, IconName, Row, Text } from "./ui";

/** What it is for, and who made it. */
export function AboutTheApp() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 16 }}>
      <Text style={{ fontSize: 15, lineHeight: 23 }}>
        {t("about.app", { app: APP_NAME })}
      </Text>
      <Person {...AUTHOR} did={t("about.made")} />
      <Person {...HELPER} did={t("about.helped")} />
      <Row wrap>
        <Open icon="code" label={t("about.code")} url={AUTHOR.code} />
        <Open icon="user" label={t("about.portfolio")} url={AUTHOR.portfolio} />
      </Row>
    </View>
  );
}

function Person({
  name,
  photo,
  did,
}: {
  name: string;
  photo: string;
  did: string;
}) {
  return (
    <Row gap={12}>
      <Avatar name={name} photo={photo} size={52} />
      <View style={{ flex: 1 }}>
        <Text kind="strong">{name}</Text>
        <Text tone="muted">{did}</Text>
      </View>
    </Row>
  );
}

/** The algorithm that is ours. The others have their papers in their own pages. */
export function AboutIgnis() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 8 }}>
        <Text kind="heading">Ignis</Text>
        <Text>{t("about.ignis")}</Text>
        <PaperDetails paper={IGNIS} />
      </View>
      <Text kind="small" tone="muted">
        {t("about.simulator", { app: APP_NAME })}{" "}
        <Text
          kind="small"
          accessibilityRole="link"
          style={{ textDecorationLine: "underline" }}
          onPress={() => Linking.openURL(SIMULATOR.paper)}
        >
          {t("about.simulatorPaper")}
        </Text>
      </Text>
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
