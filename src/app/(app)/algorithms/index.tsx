import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { HubBar, NothingHere, Whose, useHub } from "@/components/Hub";
import { Intro } from "@/components/Intro";
import { ShareButton } from "@/components/Share";
import {
  Button,
  Fetched,
  Icon,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import { useDescribe } from "@/lib/algorithms/names";
import type { Algorithm } from "@/lib/api";
import { useAlgorithms, useSavedAlgorithms } from "@/lib/data";
import { shortDate } from "@/lib/format";
import { useIsWide, useTheme } from "@/lib/theme";

const create = () => router.push("/algorithms/new");
const open = ({ id }: Algorithm) => router.push(`/algorithms/${id}`);

export default function Algorithms() {
  const { t } = useTranslation();
  const hub = useHub();
  const algorithms = useSavedAlgorithms(hub.listed);
  return (
    <Screen
      title={t("nav.algorithms")}
      tip="algorithm"
      actions={
        <Button
          kind="main"
          icon="plus"
          label={t("algorithms.new")}
          onPress={create}
        />
      }
    >
      <Intro id="algorithms">{t("algorithms.intro")}</Intro>
      <HubBar hub={hub} />
      <Fetched query={algorithms} loading={t("algorithms.loading")}>
        {(items) =>
          items.length === 0 ? (
            <NothingHere listed={hub.listed}>
              {hub.scope === "mine" && (
                <Button
                  icon="plus"
                  label={t("algorithms.new")}
                  onPress={create}
                />
              )}
            </NothingHere>
          ) : (
            <Panel style={{ paddingVertical: 4, gap: 0 }}>
              {items.map((algorithm, index) => (
                <AlgorithmRow
                  key={algorithm.id}
                  algorithm={algorithm}
                  first={index === 0}
                />
              ))}
            </Panel>
          )
        }
      </Fetched>
      {/* The list of what is public already has them */}
      {hub.scope === "mine" && !hub.listed.search && <Examples />}
    </Screen>
  );
}

function AlgorithmRow({
  algorithm,
  first,
}: {
  algorithm: Algorithm;
  first: boolean;
}) {
  const theme = useTheme();
  const { name, latestVersion, updatedAt } = algorithm;
  const description = useDescribe()(algorithm);
  return (
    <Row
      gap={14}
      style={{
        paddingVertical: 12,
        borderTopWidth: first ? 0 : 1,
        borderColor: theme.edge,
      }}
    >
      <Pressable
        accessibilityRole="link"
        onPress={() => open(algorithm)}
        style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 14 }}
      >
        <Icon name="code" size={18} color={theme.accent} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text kind="strong" numberOfLines={1}>
            {name}
          </Text>
          {!!description && (
            <Text kind="small" tone="muted" numberOfLines={1}>
              {description}
            </Text>
          )}
          <Whose of={algorithm} />
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text>v{latestVersion}</Text>
          <Text kind="small" tone="muted">
            {updatedAt && shortDate(updatedAt)}
          </Text>
        </View>
      </Pressable>
      <ShareButton iconOnly kind="algorithm" item={algorithm} name={name} />
    </Row>
  );
}

function Examples() {
  const { t } = useTranslation();
  const wide = useIsWide();
  const describe = useDescribe();
  const examples = useAlgorithms().data;
  if (!examples?.length) return null;
  return (
    <>
      <View style={{ gap: 2, marginTop: 10 }}>
        <Text kind="title" accessibilityRole="header">
          {t("algorithms.examples")}
        </Text>
        <Text tone="muted">{t("algorithms.examplesText")}</Text>
      </View>
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          flexWrap: wide ? "wrap" : undefined,
          gap: 14,
        }}
      >
        {examples.map((example) => (
          <Panel
            key={example.id}
            style={wide ? { flexBasis: "45%", flexGrow: 1 } : undefined}
          >
            <View style={{ gap: 2, flexGrow: 1 }}>
              <Text kind="heading">{example.name}</Text>
              <Text tone="muted">{describe(example)}</Text>
              {example.paper && (
                <Row gap={5} style={{ paddingTop: 4 }}>
                  <Icon name="book-open" size={12} />
                  <Text
                    kind="small"
                    tone="muted"
                    numberOfLines={1}
                    style={{ flex: 1 }}
                  >
                    {example.paper.title}
                  </Text>
                </Row>
              )}
              {example.visibility === "private" && <Whose of={example} />}
            </View>
            <Row wrap>
              <Button
                icon="code"
                label={t("runs.openCode")}
                onPress={() => open(example)}
              />
              <ShareButton
                kind="algorithm"
                item={example}
                name={example.name}
              />
            </Row>
          </Panel>
        ))}
      </View>
    </>
  );
}
