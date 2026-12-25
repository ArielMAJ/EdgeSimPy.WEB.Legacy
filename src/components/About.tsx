import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";
import { APP_NAME, AUTHOR, PAPERS, SIMULATOR } from "@/lib/about";
import { explain } from "@/lib/glossary";
import { PaperDetails } from "./Paper";
import { Avatar, Button, IconName, Row, Text } from "./ui";

/** Who made this app. */
export function AboutTheAuthor() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 14 }}>
      <Row gap={14}>
        <Avatar name={AUTHOR.name} size={56} />
        <View style={{ flex: 1 }}>
          <Text kind="title">{AUTHOR.name}</Text>
          <Text tone="muted">{t("about.role")}</Text>
        </View>
      </Row>
      <Text style={{ fontSize: 15, lineHeight: 23 }}>{t("about.author")}</Text>
      <Text style={{ fontSize: 15, lineHeight: 23 }}>
        {t("about.app", { app: APP_NAME })}
      </Text>
      <Row wrap>
        <Open icon="user" label={t("about.portfolio")} url={AUTHOR.portfolio} />
        <Open icon="linkedin" label="LinkedIn" url={AUTHOR.linkedin} />
        <Open icon="github" label="GitHub" url={AUTHOR.github} />
        <Open icon="code" label={t("about.code")} url={AUTHOR.code} />
      </Row>
    </View>
  );
}

/** Where the algorithms that come with the app are from. */
export function AboutThePapers() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 8 }}>
        <Text kind="heading">Ignis</Text>
        <Text>{t("about.ignis", { coauthor: PAPERS.ignis.coauthor })}</Text>
        <PaperDetails paper={PAPERS.ignis} />
      </View>
      <Text>{t("about.others")}</Text>
      {(["thea", "argos", "faticanti"] as const).map((id) => (
        <View key={id} style={{ gap: 8 }}>
          <Text kind="heading">{explain(id).title}</Text>
          <PaperDetails paper={PAPERS[id]} />
        </View>
      ))}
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
