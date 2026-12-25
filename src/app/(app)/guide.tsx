import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Swap } from "@/components/motion";
import { Button, Choice, Panel, Row, Screen, Text } from "@/components/ui";
import { GUIDE, explain } from "@/lib/glossary";
import { useHiddenHints, useShowAllHints } from "@/lib/hints";
import { useIsWide, useTheme } from "@/lib/theme";

const STEPS = ["create", "simulate", "watch"] as const;

export default function Guide() {
  const { t } = useTranslation();
  const wide = useIsWide();
  const theme = useTheme();
  const hidden = useHiddenHints();
  const showAll = useShowAllHints();
  const [part, setPart] = useState(GUIDE[0].id);
  const [options, setOptions] = useState(0);
  return (
    <Screen
      title={t("nav.guide")}
      upTo={wide ? undefined : { y: options, label: t("guide.up") }}
    >
      <Panel style={{ gap: 18, padding: wide ? 28 : 18 }}>
        <Text style={{ fontSize: 16, lineHeight: 25, maxWidth: 760 }}>
          {t("guide.intro")}
        </Text>
        <View style={{ flexDirection: wide ? "row" : "column", gap: 20 }}>
          {STEPS.map((step, index) => (
            <View
              key={step}
              style={{
                flex: wide ? 1 : undefined,
                flexDirection: "row",
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme.accentSoft,
                }}
              >
                <Text kind="strong">{index + 1}</Text>
              </View>
              <View style={{ flex: 1, gap: 2, paddingTop: 4 }}>
                <Text kind="heading">{t(`guide.steps.${step}.title`)}</Text>
                <Text tone="muted">{t(`guide.steps.${step}.text`)}</Text>
              </View>
            </View>
          ))}
        </View>
        <Row wrap>
          <Button
            kind="main"
            icon="play"
            label={t("guide.simulateCity")}
            onPress={() => router.push("/runs/new")}
          />
          {!!hidden?.size && (
            <Button
              icon="eye"
              label={t("guide.showTips")}
              busy={showAll.isPending}
              onPress={() => showAll.mutate()}
            />
          )}
        </Row>
      </Panel>
      <Text kind="title" accessibilityRole="header" style={{ marginTop: 10 }}>
        {t("guide.words")}
      </Text>
      <View onLayout={({ nativeEvent }) => setOptions(nativeEvent.layout.y)}>
        <Choice
          options={GUIDE.map(({ id }) => ({
            value: id,
            label: wide ? t(`guide.parts.${id}`) : t(`guide.short.${id}`),
          }))}
          value={part}
          onChange={setPart}
        />
      </View>
      <Panel style={{ padding: wide ? 28 : 18 }}>
        <Swap text={part}>
          {(shown) => (
            <View
              style={{
                flexDirection: wide ? "row" : "column",
                flexWrap: wide ? "wrap" : "nowrap",
                columnGap: 40,
                rowGap: 20,
              }}
            >
              {GUIDE.find(({ id }) => id === shown)!.terms.map((term) => (
                <View
                  key={term}
                  style={{ width: wide ? "47%" : undefined, gap: 2 }}
                >
                  <Text kind="heading">{explain(term).title}</Text>
                  <Text tone="muted">{explain(term).text}</Text>
                </View>
              ))}
            </View>
          )}
        </Swap>
      </Panel>
    </Screen>
  );
}
