import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useSaveScenario } from "@/lib/data";
import { DEFAULT_SETTINGS, buildScenario } from "@/lib/scenario/build";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";
import { AskForMore, isAboutLimits } from "./AskForMore";
import { LiveCity, NIGHT } from "./auth/LiveCity";
import { Button, Notice, Row, Text } from "./ui";

/** The first thing someone new sees: a result in two taps, or their own city. */
export function StartHere() {
  const theme = useTheme();
  const wide = useIsWide();
  const save = useSaveScenario();
  const tryExample = () =>
    save.mutate(
      {
        name: "Example city",
        description: "A small city to see how everything works",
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
          <Text kind="title">Start here</Text>
          <Text style={{ fontSize: 15, lineHeight: 23 }}>
            Here you test algorithms that decide on which servers of a city the
            apps of its users run. First you need a city, which we call a
            scenario. The example is ready to use, with 6 servers, a cloud and
            20 users.
          </Text>
          {save.error && <Notice>{save.error.message}</Notice>}
          <View style={{ gap: 8, maxWidth: 340 }}>
            <Button
              kind="main"
              roomy
              icon="zap"
              label="Try the example city"
              busy={save.isPending}
              onPress={tryExample}
            />
            <Row wrap>
              <Button
                icon="map"
                label="Create my own"
                onPress={() => router.push("/scenarios/new")}
              />
              <Button
                icon="help-circle"
                label="Read the guide"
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
