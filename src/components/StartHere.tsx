import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useSaveScenario } from "@/lib/data";
import { DEFAULT_SETTINGS, buildScenario } from "@/lib/scenario/build";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";
import { AskForMore, isAboutLimits } from "./AskForMore";
import { LiveCity, NIGHT } from "./auth/LiveCity";
import { Button, Row, Text } from "./ui";
import { Failed } from "@/components/Toasts";

/** The first thing someone new sees: a result in two taps, or their own city. */
export function StartHere() {
  const { t } = useTranslation();
  const theme = useTheme();
  const wide = useIsWide();
  const save = useSaveScenario();
  const tryExample = () =>
    save.mutate(
      {
        name: t("start.exampleName"),
        description: t("start.exampleDescription"),
        content: buildScenario(DEFAULT_SETTINGS),
      },
      {
        onSuccess: (scenarioId) =>
          router.push({ pathname: "/runs/new", params: { scenarioId } }),
      }
    );
  return (
    <>
      <View
        style={{
          flexDirection: wide ? "row-reverse" : "column",
          overflow: "hidden",
          borderRadius: RADIUS.panel,
          borderWidth: 1,
          borderColor: theme.edge,
          backgroundColor: theme.surface,
        }}
      >
        <City style={wide ? { flex: 1.1, minHeight: 360 } : { height: 190 }} />
        <View
          style={{
            flex: wide ? 1 : undefined,
            justifyContent: "center",
            gap: 16,
            padding: wide ? 36 : 20,
          }}
        >
          <Text kind="title">{t("start.title")}</Text>
          <Text style={{ fontSize: 15, lineHeight: 23 }}>
            {t("start.text")}
          </Text>
          <Failed error={save.error} />
          <View style={{ gap: 8, maxWidth: 340 }}>
            <Button
              kind="main"
              roomy
              icon="zap"
              label={t("start.tryExample")}
              busy={save.isPending}
              onPress={tryExample}
            />
            <Row wrap>
              <Button
                icon="map"
                label={t("start.createOwn")}
                onPress={() => router.push("/scenarios/new")}
              />
              <Button
                icon="help-circle"
                label={t("start.readGuide")}
                onPress={() => router.push("/guide")}
              />
            </Row>
          </View>
        </View>
      </View>
      {isAboutLimits(save.error) && <AskForMore what="limits" />}
    </>
  );
}

function City({ style }: { style: object }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  );
  return (
    <View
      aria-hidden
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
      style={[{ overflow: "hidden", backgroundColor: NIGHT.ground }, style]}
    >
      {/* Its lower part is empty, for the title of the login page */}
      {size && <LiveCity width={size.width} height={size.height * 1.8} />}
    </View>
  );
}
