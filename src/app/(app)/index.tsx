import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { CreditsLeft } from "@/components/Credits";
import { Intro } from "@/components/Intro";
import { OutcomeBar, RunStatusText } from "@/components/RunResult";
import { StartHere } from "@/components/StartHere";
import {
  Button,
  Checkbox,
  Fetched,
  Icon,
  Label,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import type { RunInfo } from "@/lib/api";
import { useAlgorithms, useRuns } from "@/lib/data";
import { shortDate } from "@/lib/format";
import type { TermName } from "@/lib/glossary";
import { useIsWide, useTheme } from "@/lib/theme";

export default function Runs() {
  const wide = useIsWide();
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
      title="Simulations"
      tip="simulation"
      actions={
        <>
          {!wide && <CreditsLeft />}
          {chosen.length > 1 && (
            <Button
              icon="columns"
              label={`Compare ${chosen.length}`}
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
            label={wide ? "New simulation" : "New"}
            onPress={() => router.push("/runs/new")}
          />
        </>
      }
    >
      <Fetched query={runs} loading="Loading your simulations">
        {(items) =>
          items.length === 0 ? (
            <StartHere />
          ) : (
            <>
              <Intro id="simulations">
                Open a simulation to watch it step by step. Mark two or more to
                compare them.
              </Intro>
              <Panel style={{ paddingVertical: 2, gap: 0 }}>
                {wide && <Heads />}
                {items.map((run, index) => (
                  <RunRow
                    key={run.id}
                    run={run}
                    first={index === 0 && !wide}
                    algorithm={nameOf(run.algorithm)}
                    chosen={chosen.includes(run.id)}
                    onToggle={() => toggle(run.id)}
                  />
                ))}
              </Panel>
            </>
          )
        }
      </Fetched>
    </Screen>
  );
}

const NUMBER = 104;

function Heads() {
  const head = (label: string, tip: TermName, width?: number) => (
    <View style={width ? { width } : { flex: 1 }}>
      <Label kind="small" tone="muted" tip={tip}>
        {label}
      </Label>
    </View>
  );
  return (
    <Row gap={12} style={{ minHeight: 30, paddingLeft: 30, paddingRight: 28 }}>
      {head("Algorithm and scenario", "algorithm")}
      {head("Result", "outcomes")}
      {head("Delay", "delay", NUMBER)}
      {head("Placed", "placed", NUMBER)}
      {head("Moves", "moves", NUMBER)}
      <Text kind="small" tone="muted" style={{ width: NUMBER }}>
        Date
      </Text>
    </Row>
  );
}

function RunRow({
  run,
  first,
  algorithm,
  chosen,
  onToggle,
}: {
  run: RunInfo;
  first: boolean;
  algorithm: string;
  chosen: boolean;
  onToggle: () => void;
}) {
  const theme = useTheme();
  const wide = useIsWide();
  const { summary } = run;
  const title = (
    <Text kind="strong" numberOfLines={1} style={{ flexShrink: 1 }}>
      {algorithm} on {run.scenarioName}
    </Text>
  );
  const result = summary ? (
    <OutcomeBar summary={summary} short={!wide} />
  ) : (
    <RunStatusText run={run} />
  );
  const number = (text: string) => (
    <Text style={{ width: NUMBER }}>{summary ? text : ""}</Text>
  );
  return (
    <Row
      gap={12}
      style={{
        borderTopWidth: first ? 0 : 1,
        borderColor: theme.line,
        paddingVertical: 7,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Compare ${algorithm} on ${run.scenarioName}`}
        accessibilityState={{ checked: chosen, disabled: !summary }}
        disabled={!summary}
        onPress={onToggle}
        hitSlop={12}
        style={{ opacity: summary ? 1 : 0.2 }}
      >
        <Checkbox on={chosen} />
      </Pressable>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push(`/runs/${run.id}`)}
        style={{
          flex: 1,
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "center" : "stretch",
          gap: wide ? 12 : 4,
        }}
      >
        {wide ? (
          <>
            <View style={{ flex: 1 }}>{title}</View>
            <View style={{ flex: 1 }}>{result}</View>
            {number(
              summary?.averageDelay == null
                ? "None"
                : `${summary.averageDelay} ms`
            )}
            {number(`${summary?.placedServices} of ${summary?.services}`)}
            {number(String(summary?.moves))}
            <Text tone="muted" style={{ width: NUMBER }}>
              {shortDate(run.createdAt)}
            </Text>
          </>
        ) : (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              {title}
              <Text kind="small" tone="muted">
                {shortDate(run.createdAt)}
              </Text>
            </Row>
            {result}
          </>
        )}
      </Pressable>
      <Icon name="chevron-right" color={theme.muted} />
    </Row>
  );
}
