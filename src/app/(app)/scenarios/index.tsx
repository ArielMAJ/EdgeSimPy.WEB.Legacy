import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Intro } from "@/components/Intro";
import { CityPicture } from "@/components/CityPicture";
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
import {
  useDeleteScenario,
  useScenarioPicture,
  useScenarios,
} from "@/lib/data";
import { summarize } from "@/lib/scenario/summary";
import { useIsWide } from "@/lib/theme";

const MAX_PICTURES = 12;
const create = () => router.push("/scenarios/new");

export default function Scenarios() {
  const wide = useIsWide();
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
              <View
                style={{
                  flexDirection: wide ? "row" : "column",
                  flexWrap: wide ? "wrap" : "nowrap",
                  gap: 14,
                }}
              >
                {items.map((scenario, index) => (
                  <ScenarioCard
                    key={scenario.id}
                    scenario={scenario}
                    // Each picture is a file to download
                    drawn={index < MAX_PICTURES}
                    onRemove={() => setRemoving(scenario)}
                  />
                ))}
              </View>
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

function ScenarioCard({
  scenario,
  drawn,
  onRemove,
}: {
  scenario: ScenarioInfo;
  drawn: boolean;
  onRemove: () => void;
}) {
  const wide = useIsWide();
  const picture = useScenarioPicture(
    drawn && scenario.ready ? scenario : undefined
  );
  return (
    <Panel
      style={{
        // Three in a row, whatever is in the last one
        width: wide ? "31.8%" : undefined,
        padding: 12,
      }}
    >
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push(`/scenarios/${scenario.id}`)}
        style={{ gap: 10, flexGrow: 1 }}
      >
        <CityPicture scenario={picture.data} height={wide ? 150 : 130} />
        <View style={{ gap: 2, paddingHorizontal: 2 }}>
          <Text kind="heading" numberOfLines={1}>
            {scenario.name}
          </Text>
          <Text kind="small" tone="muted">
            {summarize(scenario)}
          </Text>
          {!!scenario.description && (
            <Text kind="small" tone="muted" numberOfLines={2}>
              {scenario.description}
            </Text>
          )}
        </View>
      </Pressable>
      <Row>
        <View style={{ flex: 1 }}>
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
        </View>
        <Button
          iconOnly
          icon="trash-2"
          label={`Delete ${scenario.name}`}
          onPress={onRemove}
        />
      </Row>
    </Panel>
  );
}
