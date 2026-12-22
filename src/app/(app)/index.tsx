import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { OutcomeBar, RunStatusText } from "@/components/RunResult";
import {
  Button,
  Empty,
  Fetched,
  Icon,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import type { RunInfo } from "@/lib/api";
import { useAlgorithms, useRuns } from "@/lib/data";
import { useIsWide, useTheme } from "@/lib/theme";

export default function Runs() {
  const runs = useRuns();
  const algorithms = useAlgorithms();
  const [chosen, setChosen] = useState<string[]>([]);
  const nameOf = (id: string) =>
    algorithms.data?.find((algorithm) => algorithm.id === id)?.name ?? id;
  const toggle = (id: string) =>
    setChosen((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : [...current, id]
    );

  return (
    <Screen
      title="Runs"
      actions={
        <>
          {chosen.length > 1 && (
            <Button
              icon="columns"
              label={`Compare ${chosen.length} runs`}
              onPress={() =>
                router.push({
                  pathname: "/compare",
                  params: { ids: chosen.join() },
                })
              }
            />
          )}
          <Button
            kind="main"
            icon="play"
            label="New run"
            onPress={() => router.push("/runs/new")}
          />
        </>
      }
    >
      <Fetched query={runs} loading="Loading your runs">
        {(items) =>
          items.length === 0 ? (
            <Empty
              title="Run your first simulation"
              message="A run applies an algorithm to a scenario: a city with servers, users and the services they need. Start by creating a scenario."
            >
              <Button
                kind="main"
                icon="map"
                label="Create a scenario"
                onPress={() => router.push("/scenarios/new")}
              />
            </Empty>
          ) : (
            <Panel style={{ paddingVertical: 4, gap: 0 }}>
              {items.map((run) => (
                <RunRow
                  key={run.id}
                  run={run}
                  algorithm={nameOf(run.algorithm)}
                  chosen={chosen.includes(run.id)}
                  onToggle={() => toggle(run.id)}
                />
              ))}
            </Panel>
          )
        }
      </Fetched>
    </Screen>
  );
}

function RunRow({
  run,
  algorithm,
  chosen,
  onToggle,
}: {
  run: RunInfo;
  algorithm: string;
  chosen: boolean;
  onToggle: () => void;
}) {
  const theme = useTheme();
  const wide = useIsWide();
  return (
    <Row
      gap={12}
      style={{
        borderBottomWidth: 1,
        borderColor: theme.line,
        paddingVertical: 12,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Compare ${algorithm} on ${run.scenarioName}`}
        accessibilityState={{ checked: chosen, disabled: !run.summary }}
        disabled={!run.summary}
        onPress={onToggle}
        hitSlop={12}
        style={{
          width: 22,
          height: 22,
          borderRadius: 4,
          borderWidth: 2,
          borderColor: theme.ink,
          opacity: run.summary ? 1 : 0.2,
          backgroundColor: chosen ? theme.action : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {chosen && <Icon name="check" size={16} color={theme.onAction} />}
      </Pressable>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push(`/runs/${run.id}`)}
        style={{
          flex: 1,
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "center" : "stretch",
          gap: wide ? 24 : 8,
        }}
      >
        <View style={{ flex: wide ? 1 : undefined }}>
          <Text kind="strong">
            {algorithm} on {run.scenarioName}
          </Text>
          <Text kind="small" tone="muted">
            {new Date(run.createdAt).toLocaleString()}
          </Text>
        </View>
        <View style={{ flex: wide ? 1 : undefined }}>
          {run.summary ? (
            <OutcomeBar summary={run.summary} />
          ) : (
            <RunStatusText run={run} />
          )}
        </View>
      </Pressable>
      <Icon name="chevron-right" color={theme.muted} />
    </Row>
  );
}
