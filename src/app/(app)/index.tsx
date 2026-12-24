import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { CreditsLeft } from "@/components/Credits";
import { Intro } from "@/components/Intro";
import { OnTime, OutcomeBar, RunStatusText } from "@/components/RunResult";
import { NextStep } from "@/components/NextStep";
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
          {/* On a computer both are always on the left */}
          {!wide && (
            <>
              <CreditsLeft />
              <Button
                kind="main"
                icon="play"
                label="New"
                onPress={() => router.push("/runs/new")}
              />
            </>
          )}
        </>
      }
      footer={
        chosen.length > 0 && (
          <CompareBar chosen={chosen} onClear={() => setChosen([])} />
        )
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
              {!chosen.length && algorithms.data && (
                <NextStep runs={items} algorithms={algorithms.data} />
              )}
              <Panel style={{ paddingVertical: 4, gap: 0 }}>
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

const NUMBER = 92;
const SHARE = 76;

function CompareBar({
  chosen,
  onClear,
}: {
  chosen: string[];
  onClear: () => void;
}) {
  const theme = useTheme();
  return (
    <Row
      style={{
        padding: 12,
        borderTopWidth: 1,
        borderColor: theme.edge,
        backgroundColor: theme.surface,
        justifyContent: "center",
      }}
    >
      <Text style={{ flexShrink: 1 }}>
        {chosen.length === 1
          ? "Mark one more to compare."
          : `${chosen.length} simulations marked.`}
      </Text>
      <Button label="Clear" onPress={onClear} />
      <Button
        kind="main"
        icon="columns"
        label={`Compare ${chosen.length}`}
        disabled={chosen.length < 2}
        onPress={() =>
          router.push({ pathname: "/compare", params: { ids: chosen.join() } })
        }
      />
    </Row>
  );
}

function Heads() {
  const head = (label: string, tip: TermName, width?: number) => (
    <View style={width ? { width } : { flex: 1 }}>
      <Label kind="small" tone="muted" tip={tip}>
        {label}
      </Label>
    </View>
  );
  return (
    <Row gap={14} style={{ minHeight: 38, paddingLeft: 32, paddingRight: 30 }}>
      {head("On time", "onTime", SHARE)}
      {head("Algorithm and scenario", "algorithm")}
      {head("Requests", "outcomes")}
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
  const share = (
    <View style={{ width: wide ? SHARE : 56 }}>
      {summary && <OnTime summary={summary} />}
    </View>
  );
  return (
    <Row
      gap={14}
      style={{
        borderTopWidth: first ? 0 : 1,
        borderColor: theme.edge,
        paddingVertical: 12,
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
          flexDirection: "row",
          alignItems: "center",
          gap: wide ? 14 : 10,
        }}
      >
        {wide ? (
          <>
            {share}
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
            {share}
            <View style={{ flex: 1, gap: 5 }}>
              {title}
              <Row gap={10}>
                <View style={{ flex: 1 }}>{result}</View>
                <Text kind="small" tone="muted">
                  {shortDate(run.createdAt)}
                </Text>
              </Row>
            </View>
          </>
        )}
      </Pressable>
      <Icon name="chevron-right" color={theme.muted} />
    </Row>
  );
}
