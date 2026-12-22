import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Intro } from "@/components/Intro";
import { StartHere } from "@/components/StartHere";
import {
  Button,
  ConfirmSheet,
  Fetched,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import type { ScenarioInfo } from "@/lib/api";
import { useDeleteScenario, useScenarios } from "@/lib/data";
import { summarize } from "@/lib/scenario/summary";
import { useTheme } from "@/lib/theme";

const create = () => router.push("/scenarios/new");

export default function Scenarios() {
  const theme = useTheme();
  const scenarios = useScenarios();
  const remove = useDeleteScenario();
  const [removing, setRemoving] = useState<ScenarioInfo | null>(null);
  return (
    <Screen
      title="Scenarios"
      tip="scenario"
      actions={
        <Button kind="main" icon="plus" label="New scenario" onPress={create} />
      }
    >
      <Fetched query={scenarios} loading="Loading your scenarios">
        {(items) =>
          items.length === 0 ? (
            <StartHere />
          ) : (
            <>
              <Intro id="scenarios">
                Each scenario is a city to test algorithms on. Open one to
                change it, or simulate it.
              </Intro>
              <Panel style={{ paddingVertical: 2, gap: 0 }}>
                {items.map((scenario, index) => (
                  <Row
                    key={scenario.id}
                    gap={8}
                    style={{
                      borderTopWidth: index ? 1 : 0,
                      borderColor: theme.line,
                      paddingVertical: 6,
                    }}
                  >
                    <Pressable
                      accessibilityRole="link"
                      onPress={() => router.push(`/scenarios/${scenario.id}`)}
                      style={{ flex: 1 }}
                    >
                      <Text kind="strong" numberOfLines={1}>
                        {scenario.name}
                      </Text>
                      <Text kind="small" tone="muted" numberOfLines={1}>
                        {summarize(scenario)}
                        {scenario.description && `. ${scenario.description}`}
                      </Text>
                    </Pressable>
                    <Row>
                      <Button
                        icon="play"
                        label="Simulate"
                        disabled={!scenario.ready}
                        onPress={() =>
                          router.push({
                            pathname: "/runs/new",
                            params: { scenarioId: scenario.id },
                          })
                        }
                      />
                      <Button
                        iconOnly
                        icon="trash-2"
                        label={`Delete ${scenario.name}`}
                        onPress={() => setRemoving(scenario)}
                      />
                    </Row>
                  </Row>
                ))}
              </Panel>
            </>
          )
        }
      </Fetched>
      <View>
        <ConfirmSheet
          title={`Delete ${removing?.name ?? "scenario"}?`}
          message={
            remove.error?.message ??
            "It will be gone for good. Simulations you already made with it stay."
          }
          action="Delete scenario"
          open={!!removing}
          busy={remove.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            remove.mutate(removing!.id, { onSuccess: () => setRemoving(null) })
          }
        />
      </View>
    </Screen>
  );
}
