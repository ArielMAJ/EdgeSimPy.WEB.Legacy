import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { CreditsLeft } from "@/components/Credits";
import {
  HubBar,
  NothingHere,
  Whose,
  isAllMine,
  useHub,
} from "@/components/Hub";
import { Intro } from "@/components/Intro";
import { OnTime, OutcomeBar, RunStatusText } from "@/components/RunResult";
import { NextStep } from "@/components/NextStep";
import { StartHere } from "@/components/StartHere";
import {
  Button,
  Checkbox,
  Fetched,
  Label,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import type { RunInfo } from "@/lib/api";
import { ShareButton } from "@/components/Share";
import { useAlgorithmNames } from "@/lib/algorithms/names";
import { useAlgorithms, useRuns } from "@/lib/data";
import { number, shortDate } from "@/lib/format";
import type { TermName } from "@/lib/glossary";
import { useIsWide, useTheme } from "@/lib/theme";

export default function Runs() {
  const { t } = useTranslation();
  const wide = useIsWide();
  const hub = useHub();
  const runs = useRuns(hub.listed);
  // The same in every list, so that it does not come and go with the one that is chosen
  const isNew = useRuns().data?.length === 0;
  const nameOf = useAlgorithmNames();
  const algorithms = useAlgorithms();
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) =>
    setChosen((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : [...current, id]
    );

  return (
    <Screen
      title={t("nav.simulations")}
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
                label={t("runs.new")}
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
      {isNew && <StartHere />}
      <Fetched query={runs} loading={t("runs.loading")}>
        {(items) =>
          items.length === 0 ? (
            <>
              <HubBar hub={hub} />
              {!(isNew && isAllMine(hub)) && (
                <NothingHere listed={hub.listed} />
              )}
            </>
          ) : (
            <>
              {!isNew && <Intro id="simulations">{t("runs.intro")}</Intro>}
              <HubBar hub={hub} />
              {isAllMine(hub) && !chosen.length && algorithms.data && (
                <NextStep runs={items} algorithms={algorithms.data} />
              )}
              <Panel style={{ paddingVertical: 4, gap: 0 }}>
                {wide && <Heads />}
                {items.map((run, index) => (
                  <RunRow
                    key={run.id}
                    run={run}
                    first={index === 0 && !wide}
                    algorithm={nameOf(run)}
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
  const { t } = useTranslation();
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
          ? t("runs.markOneMore")
          : t("runs.marked", { count: chosen.length })}
      </Text>
      <Button label={t("runs.clear")} onPress={onClear} />
      <Button
        kind="main"
        icon="columns"
        label={t("runs.compare", { amount: chosen.length })}
        disabled={chosen.length < 2}
        onPress={() =>
          router.push({ pathname: "/compare", params: { ids: chosen.join() } })
        }
      />
    </Row>
  );
}

function Heads() {
  const { t } = useTranslation();
  const head = (label: string, tip: TermName, width?: number) => (
    <View style={width ? { width } : { flex: 1 }}>
      <Label kind="small" tone="muted" tip={tip}>
        {label}
      </Label>
    </View>
  );
  return (
    <Row gap={14} style={{ minHeight: 38, paddingLeft: 32, paddingRight: 50 }}>
      {head(t("runs.heads.onTime"), "onTime", SHARE)}
      {head(t("runs.heads.name"), "algorithm")}
      {head(t("runs.heads.requests"), "outcomes")}
      {head(t("runs.heads.delay"), "delay", NUMBER)}
      {head(t("runs.heads.placed"), "placed", NUMBER)}
      {head(t("runs.heads.moves"), "moves", NUMBER)}
      <Text kind="small" tone="muted" style={{ width: NUMBER }}>
        {t("runs.heads.date")}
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
  const { t } = useTranslation();
  const theme = useTheme();
  const wide = useIsWide();
  const { summary } = run;
  const name = t("common.on", { algorithm, scenario: run.scenarioName });
  const title = (
    <View style={{ gap: 2 }}>
      <Text kind="strong" numberOfLines={1} style={{ flexShrink: 1 }}>
        {name}
      </Text>
      <Whose of={run} />
    </View>
  );
  const result = summary ? (
    <OutcomeBar summary={summary} short={!wide} />
  ) : (
    <RunStatusText run={run} />
  );
  const cell = (text: string) => (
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
        accessibilityLabel={t("runs.compareRun", { run: name })}
        aria-checked={chosen}
        aria-disabled={!summary}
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
            {cell(
              summary?.averageDelay == null
                ? t("common.none")
                : `${number(summary.averageDelay)} ms`
            )}
            {cell(
              t("common.amountOf", {
                used: summary?.placedServices,
                total: summary?.services,
              })
            )}
            {cell(String(summary?.moves))}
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
      <ShareButton iconOnly kind="run" item={run} name={name} />
    </Row>
  );
}
