import { useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { OutcomeBar, percent } from "@/components/RunResult";
import { Empty, Fetched, Notice, Panel, Screen, Text } from "@/components/ui";
import type { RunInfo, RunSummary } from "@/lib/api";
import { useAlgorithms, useRuns } from "@/lib/data";
import { useIsWide, useTheme } from "@/lib/theme";

interface Measure {
  label: string;
  value: (summary: RunSummary) => number | null;
  show: (value: number, summary: RunSummary) => string;
  best?: "high" | "low";
}

const plain = (value: number) => String(value);
const share = (value: number, { requests }: RunSummary) =>
  percent(value, requests);

const MEASURES: Measure[] = [
  {
    label: "Answered on time",
    value: (s) => s.answeredRequests - s.lateRequests,
    show: share,
    best: "high",
  },
  { label: "Late", value: (s) => s.lateRequests, show: share, best: "low" },
  {
    label: "Waiting",
    value: (s) => s.waitingRequests,
    show: share,
    best: "low",
  },
  {
    label: "Average delay of answers",
    value: (s) => s.averageDelay,
    show: (value) => `${value} ms`,
    best: "low",
  },
  {
    label: "Services placed",
    value: (s) => s.placedServices,
    show: (value, s) => `${value} of ${s.services}`,
    best: "high",
  },
  { label: "Moves between servers", value: (s) => s.moves, show: plain },
  {
    label: "Average power",
    value: (s) => s.averagePower,
    show: (value) => `${Math.round(value)} W`,
    best: "low",
  },
  { label: "Steps", value: (s) => s.steps, show: plain },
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
    <Screen title="Compare runs">
      <Fetched query={runs} loading="Loading your runs">
        {(items) => {
          const chosen = ids
            .split(",")
            .map((id) => items.find((run) => run.id === id))
            .filter((run): run is RunInfo & { summary: RunSummary } =>
              Boolean(run?.summary)
            );
          return chosen.length < 2 ? (
            <Empty
              title="Choose at least two runs"
              message="Mark finished runs in your list, then compare them."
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
  const comparable =
    new Set(runs.map((run) => `${run.scenarioId}-${run.summary.steps}`))
      .size === 1;
  return (
    <>
      {!comparable && (
        <Notice tone="late">
          These runs used different scenarios or numbers of steps, so their
          numbers can&apos;t be compared directly.
        </Notice>
      )}
      <Panel>
        <ScrollView horizontal>
          <View>
            <View style={{ flexDirection: "row", paddingBottom: 12 }}>
              {wide && <View style={{ width: column }} />}
              {runs.map((run) => (
                <View
                  key={run.id}
                  style={{ width: column, paddingRight: 16, gap: 8 }}
                >
                  <View>
                    <Text kind="heading">{nameOf(run.algorithm)}</Text>
                    <Text kind="small" tone="muted">
                      {run.scenarioName}
                    </Text>
                  </View>
                  <OutcomeBar summary={run.summary} />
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
                    borderColor: theme.line,
                    paddingVertical: 10,
                  }}
                >
                  <Text
                    style={{
                      width: wide ? column : undefined,
                      paddingRight: 12,
                    }}
                    tone="muted"
                  >
                    {measure.label}
                  </Text>
                  <View style={{ flexDirection: "row" }}>
                    {runs.map((run, index) => {
                      const value = values[index];
                      const isBest = best !== null && value === best;
                      return (
                        <Text
                          key={run.id}
                          kind={isBest ? "strong" : "body"}
                          style={{ width: column }}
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
