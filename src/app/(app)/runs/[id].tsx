import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { Intro } from "@/components/Intro";
import { OutcomeBar, RunStatusText } from "@/components/RunResult";
import {
  Button,
  ConfirmSheet,
  Fetched,
  Label,
  Notice,
  Panel,
  Row,
  Screen,
  Text,
  Tip,
} from "@/components/ui";
import { Transport } from "@/components/viewer/Transport";
import { Viewer } from "@/components/viewer/Viewer";
import { usePlayer } from "@/components/viewer/usePlayer";
import { RunInfo, RunSummary, queries } from "@/lib/api";
import {
  useAlgorithms,
  useDeleteRun,
  useRun,
  useStartRun,
  useTrace,
} from "@/lib/data";
import { downloadText, saveTextFile } from "@/lib/files";
import { useSession } from "@/lib/session";
import type { TermName } from "@/lib/glossary";
import { useIsWide, useTheme } from "@/lib/theme";
import { Trace, findNotableSteps } from "@/lib/trace";

export default function RunScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const run = useRun(id);
  const trace = useTrace(run.data);
  const algorithms = useAlgorithms();

  if (run.data && trace.data) {
    return <FinishedRun key={id} run={run.data} trace={trace.data} />;
  }
  const algorithm = algorithms.data?.find(
    (option) => option.id === run.data?.algorithm
  );
  return (
    <Screen
      title={run.data?.scenarioName ?? "Simulation"}
      subtitle={algorithm?.name}
      actions={run.data && <RunActions run={run.data} />}
    >
      <Fetched query={run} loading="Loading the simulation">
        {(data) =>
          data.status === "succeeded" ? (
            <Fetched query={trace} loading="Loading every step">
              {() => null}
            </Fetched>
          ) : (
            <UnfinishedRun run={data} />
          )
        }
      </Fetched>
    </Screen>
  );
}

function UnfinishedRun({ run }: { run: RunInfo }) {
  const theme = useTheme();
  const start = useStartRun();
  if (run.status === "failed") {
    return (
      <Notice>
        {run.error ?? "The simulation failed without saying why."}
      </Notice>
    );
  }
  return (
    <Panel>
      <Row>
        {run.status !== "created" && <ActivityIndicator color={theme.ink} />}
        <RunStatusText run={run} />
      </Row>
      <Text tone="muted">
        {run.status === "created"
          ? "If it doesn't start by itself in a few seconds, start it here."
          : "You can leave this page. The simulation continues, and appears in your list."}
      </Text>
      {run.status === "created" && (
        <Row>
          <Button
            icon="play"
            label="Start simulation"
            busy={start.isPending}
            onPress={() => start.mutate(run.id)}
          />
        </Row>
      )}
      {start.error && <Notice>{start.error.message}</Notice>}
      {isAboutLimits(start.error) && <AskForMore what="limits" />}
    </Panel>
  );
}

function FinishedRun({ run, trace }: { run: RunInfo; trace: Trace }) {
  const player = usePlayer(trace.frames.length);
  const notable = useMemo(() => findNotableSteps(trace), [trace]);
  const algorithms = useAlgorithms();
  const name =
    algorithms.data?.find(({ id }) => id === run.algorithm)?.name ??
    run.algorithm;
  const { summary } = trace;
  return (
    <Screen
      full
      title={`${name} on ${run.scenarioName}`}
      actions={<RunActions run={run} />}
      footer={
        <Transport
          player={player}
          step={trace.frames[player.index].step}
          lastStep={summary.steps}
          notable={notable}
        />
      }
    >
      <Intro id="viewer">
        Press play to watch the city. Blue users got their answers on time,
        orange ones too late. Tap a user or a server to follow it, and the
        question marks to know what something is.
      </Intro>
      <Summary summary={summary} />
      <Viewer trace={trace} player={player} />
    </Screen>
  );
}

function Summary({ summary }: { summary: RunSummary }) {
  const wide = useIsWide();
  const numbers: [string, string, TermName][] = [
    [
      "Average delay",
      summary.averageDelay === null ? "None" : `${summary.averageDelay} ms`,
      "delay",
    ],
    [
      wide ? "Services placed" : "Placed",
      `${summary.placedServices} of ${summary.services}`,
      "placed",
    ],
    ["Moves", String(summary.moves), "moves"],
    ["Power", `${Math.round(summary.averagePower)} W`, "power"],
  ];
  return (
    <Panel
      style={{
        flexDirection: wide ? "row" : "column",
        alignItems: wide ? "center" : undefined,
        gap: wide ? 24 : 8,
        paddingVertical: 8,
      }}
    >
      <Row gap={6} style={{ flex: wide ? 1 : undefined }}>
        <View style={{ flex: 1 }}>
          <OutcomeBar summary={summary} />
        </View>
        <Tip about="outcomes" />
      </Row>
      <Row gap={wide ? 24 : 8} style={{ justifyContent: "space-between" }}>
        {numbers.map(([label, value, tip]) => (
          <View key={label}>
            <Text kind="heading">{value}</Text>
            <Label kind="small" tone="muted" tip={tip}>
              {label}
            </Label>
          </View>
        ))}
      </Row>
    </Panel>
  );
}

function RunActions({ run }: { run: RunInfo }): ReactNode {
  const wide = useIsWide();
  const { request } = useSession();
  const remove = useDeleteRun();
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const { run: files } = await request<{ run: { metricsUrl: string } }>(
        queries.runFiles,
        { id: run.id }
      );
      await saveTextFile(
        `${run.algorithm}-${run.id.slice(0, 8)}-metrics.json`,
        await downloadText(files.metricsUrl)
      );
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {error && <Notice>{error}</Notice>}
      {run.status === "succeeded" && (
        <Button
          iconOnly={!wide}
          icon="download"
          label="Raw data"
          busy={saving}
          onPress={save}
        />
      )}
      <Button
        iconOnly={!wide}
        icon="repeat"
        label="Simulate again"
        onPress={() =>
          router.push({
            pathname: "/runs/new",
            params: { scenarioId: run.scenarioId },
          })
        }
      />
      <Button
        iconOnly
        icon="trash-2"
        label="Delete simulation"
        onPress={() => setAsking(true)}
      />
      <ConfirmSheet
        title="Delete this simulation?"
        message={
          remove.error?.message ??
          "Its results will be gone for good. The scenario stays, and the credit it used doesn't come back."
        }
        action="Delete simulation"
        open={asking}
        busy={remove.isPending}
        onClose={() => setAsking(false)}
        onConfirm={() =>
          remove.mutate(run.id, {
            onSuccess: () => {
              setAsking(false);
              router.replace("/");
            },
          })
        }
      />
    </>
  );
}
