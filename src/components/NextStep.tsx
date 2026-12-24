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
            ? `Would ${step.algorithm.name} do better?`
            : "See which one did better"}
        </Text>
        <Text tone="muted">
          {step.kind === "try"
            ? `Simulate ${step.scenarioName} with it, and then compare the results.`
            : `${step.scenarioName} was simulated with every algorithm.`}
        </Text>
      </View>
      {step.kind === "try" ? (
        <Button
          icon="play"
          label={`Simulate with ${step.algorithm.name}`}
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
          label="Compare the results"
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
