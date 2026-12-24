import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { View } from "react-native";
import type { Algorithm, RunInfo } from "@/lib/api";
import { findNextStep } from "@/lib/next-step";
import { useIsWide } from "@/lib/theme";
import { Button, Panel, Text } from "./ui";

/** What to do with the last result, for who doesn't know what else is here. */
export function NextStep({
  runs,
  algorithms,
}: {
  runs: RunInfo[];
  algorithms: Algorithm[];
}) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const step = findNextStep(runs, algorithms);
  if (!step) return null;
  return (
    <Panel
      style={{
        flexDirection: wide ? "row" : "column",
        alignItems: wide ? "center" : "stretch",
      }}
    >
      <View style={{ flex: wide ? 1 : undefined, gap: 2 }}>
        <Text kind="heading">
          {step.kind === "try"
            ? t("next.wouldBetter", { algorithm: step.algorithm.name })
            : t("next.whichBetter")}
        </Text>
        <Text tone="muted">
          {step.kind === "try"
            ? t("next.simulateIt", { scenario: step.scenarioName })
            : t("next.everyAlgorithm", { scenario: step.scenarioName })}
        </Text>
      </View>
      {step.kind === "try" ? (
        <Button
          icon="play"
          label={t("next.simulateWith", { algorithm: step.algorithm.name })}
          onPress={() =>
            router.push({
              pathname: "/runs/new",
              params: {
                scenarioId: step.scenarioId,
                algorithm: step.algorithm.id,
              },
            })
          }
        />
      ) : (
        <Button
          icon="columns"
          label={t("next.compare")}
          onPress={() =>
            router.push({
              pathname: "/compare",
              params: { ids: step.ids.join() },
            })
          }
        />
      )}
    </Panel>
  );
}
