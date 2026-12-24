import { useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { OnTime, OutcomeBar, percent } from "@/components/RunResult";
import {
  Empty,
  Fetched,
  Label,
  Notice,
  Panel,
  Screen,
  Text,
} from "@/components/ui";
import type { RunInfo, RunSummary } from "@/lib/api";
import { useAlgorithms, useRuns } from "@/lib/data";
import type { TermName } from "@/lib/glossary";
import { useIsWide, useTheme } from "@/lib/theme";

interface Measure {
  label: string;
  tip?: TermName;
  value: (summary: RunSummary) => number | null;
  show: (value: number, summary: RunSummary) => string;
  best?: "high" | "low";
}

const plain = (value: number) => String(value);
const share = (value: number, { requests }: RunSummary) =>
  percent(value, requests);

const MEASURES: Measure[] = [
  {
    label: "On time",
    tip: "onTime",
    value: (s) => s.answeredRequests - s.lateRequests,
    show: share,
    best: "high",
  },
  {
    label: "Late",
    tip: "late",
    value: (s) => s.lateRequests,
    show: share,
    best: "low",
  },
  {
    label: "Waiting",
    tip: "waiting",
    value: (s) => s.waitingRequests,
    show: share,
    best: "low",
  },
  {
    label: "Average delay",
    tip: "delay",
    value: (s) => s.averageDelay,
    show: (value) => `${value} ms`,
    best: "low",
  },
  {
    label: "Services placed",
    tip: "placed",
    value: (s) => s.placedServices,
    show: (value, s) => `${value} of ${s.services}`,
    best: "high",
  },
  { label: "Moves", tip: "moves", value: (s) => s.moves, show: plain },
  {
    label: "Average power",
    tip: "power",
    value: (s) => s.averagePower,
    show: (value) => `${Math.round(value)} W`,
    best: "low",
  },
  { label: "Steps", tip: "steps", value: (s) => s.steps, show: plain },
];

const COLUMN = 200;
const NARROW_COLUMN = 156;

export default function Compare() {
  const { ids = "" } = useLocalSearchParams<{ ids: string }>();
  const runs = useRuns();
  const algorithms = useAlgorithms();
  const nameOf = (id: string) =>
    algorithms.data?.find((algorithm) => algorithm.id === id)?.name ?? id;
  return (
    <Screen title="Compare simulations">
      <Fetched query={runs} loading="Loading your simulations">
        {(items) => {
          const chosen = ids
            .split(",")
            .map((id) => items.find((run) => run.id === id))
            .filter((run): run is RunInfo & { summary: RunSummary } =>
              Boolean(run?.summary)
            );
          return chosen.length < 2 ? (
            <Empty
              title="Choose at least two simulations"
              message="Mark finished simulations in your list, then compare them."
            />
          ) : (
            <Table runs={chosen} nameOf={nameOf} />
          );
        }}
      </Fetched>
    </Screen>
  );
}

function Table({
  runs,
  nameOf,
}: {
  runs: (RunInfo & { summary: RunSummary })[];
  nameOf: (id: string) => string;
}) {
  const theme = useTheme();
  // On a phone the measure goes above its values, so that two runs fit side by side
  const wide = useIsWide();
  const column = wide ? COLUMN : NARROW_COLUMN;
  // They share the room there is, and scroll when there are many
  const cell = { flexGrow: 1, flexBasis: column, minWidth: column };
  const comparable =
    new Set(runs.map((run) => `${run.scenarioId}-${run.summary.steps}`))
      .size === 1;
  return (
    <>
      {!comparable && (
        <Notice tone="late">
          These simulations used different scenarios or numbers of steps, so
          their numbers can&apos;t be compared directly.
        </Notice>
      )}
      <Panel>
        <ScrollView horizontal contentContainerStyle={{ minWidth: "100%" }}>
          <View style={{ flexGrow: 1 }}>
            <View style={{ flexDirection: "row", paddingBottom: 12 }}>
              {wide && <View style={{ width: column }} />}
              {runs.map((run) => (
                <View
                  key={run.id}
                  style={{ ...cell, paddingRight: 24, gap: 8 }}
                >
                  <View>
                    <Text kind="heading">{nameOf(run.algorithm)}</Text>
                    <Text kind="small" tone="muted">
                      {run.scenarioName}
                    </Text>
                  </View>
                  <OnTime summary={run.summary} />
                  <OutcomeBar short summary={run.summary} />
                </View>
              ))}
            </View>
            {MEASURES.map((measure) => {
              const values = runs.map((run) => measure.value(run.summary));
              const known = values.filter((value) => value !== null);
              const best =
                measure.best && comparable && new Set(known).size > 1
                  ? Math[measure.best === "high" ? "max" : "min"](...known)
                  : null;
              return (
                <View
                  key={measure.label}
                  style={{
                    flexDirection: wide ? "row" : "column",
                    borderTopWidth: 1,
                    borderColor: theme.edge,
                    paddingVertical: 10,
                  }}
                >
                  <View style={{ width: wide ? column : undefined }}>
                    <Label tone="muted" tip={measure.tip}>
                      {measure.label}
                    </Label>
                  </View>
                  <View style={{ flexDirection: "row", flexGrow: 1 }}>
                    {runs.map((run, index) => {
                      const value = values[index];
                      const isBest = best !== null && value === best;
                      return (
                        <Text
                          key={run.id}
                          kind={isBest ? "strong" : "body"}
                          style={cell}
                        >
                          {value === null
                            ? "None"
                            : measure.show(value, run.summary)}
                          {isBest ? " (best)" : ""}
                        </Text>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </Panel>
    </>
  );
}
