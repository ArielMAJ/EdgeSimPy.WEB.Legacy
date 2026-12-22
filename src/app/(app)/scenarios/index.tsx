import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  Button,
  ConfirmSheet,
  Empty,
  Fetched,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import type { ScenarioInfo } from "@/lib/api";
import { useDeleteScenario, useScenarios } from "@/lib/data";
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
      actions={
        <Button kind="main" icon="plus" label="New scenario" onPress={create} />
      }
    >
      <Fetched query={scenarios} loading="Loading your scenarios">
        {(items) =>
          items.length === 0 ? (
            <Empty
              title="Create your first scenario"
              message="Answer a few questions to get a city that is ready to run, or bring an EdgeSimPy file you already have."
            >
              <Button
                kind="main"
                icon="plus"
                label="New scenario"
                onPress={create}
              />
            </Empty>
          ) : (
            <Panel style={{ paddingVertical: 4, gap: 0 }}>
              {items.map((scenario) => (
                <Row
                  key={scenario.id}
                  wrap
                  gap={12}
                  style={{
                    borderBottomWidth: 1,
                    borderColor: theme.line,
                    paddingVertical: 12,
                  }}
                >
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => router.push(`/scenarios/${scenario.id}`)}
                    style={{ flexGrow: 1, flexBasis: 240, flexShrink: 1 }}
                  >
                    <Text kind="strong">{scenario.name}</Text>
                    <Text kind="small" tone="muted">
                      {summarize(scenario)}
                    </Text>
                    {scenario.description !== "" && (
                      <Text kind="small" numberOfLines={2}>
                        {scenario.description}
                      </Text>
                    )}
                  </Pressable>
                  <Row>
                    <Button
                      icon="play"
                      label="Run"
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
          )
        }
      </Fetched>
      <View>
        <ConfirmSheet
          title={`Delete ${removing?.name ?? "scenario"}?`}
          message={
            remove.error?.message ??
            "It will be gone for good. Runs you already made with it stay."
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

function summarize({ counts, ready }: ScenarioInfo): string {
  if (!ready) return "Its file was never uploaded";
  const count = (type: string) =>
    counts.find((item) => item.type === type)?.count ?? 0;
  return `${count("EdgeServer")} servers, ${count("User")} users, ${count("Service")} services`;
}
