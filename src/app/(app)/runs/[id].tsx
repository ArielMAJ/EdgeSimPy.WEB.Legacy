import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useMemo, useState } from "react";
import { ActivityIndicator } from "react-native";
import { OutcomeBar, RunStatusText } from "@/components/RunResult";
import {
  Button,
  ConfirmSheet,
  Fetched,
  Notice,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import { Transport } from "@/components/viewer/Transport";
import { Viewer } from "@/components/viewer/Viewer";
import { usePlayer } from "@/components/viewer/usePlayer";
import { RunInfo, queries } from "@/lib/api";
import {
  useAlgorithms,
  useDeleteRun,
  useRun,
  useStartRun,
  useTrace,
} from "@/lib/data";
import { downloadText, saveTextFile } from "@/lib/files";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";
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
      title={run.data?.scenarioName ?? "Run"}
      subtitle={algorithm?.name}
      actions={run.data && <RunActions run={run.data} />}
    >
      <Fetched query={run} loading="Loading the run">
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
    return <Notice>{run.error ?? "The run failed without saying why."}</Notice>;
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
          : "You can leave this page. The run continues, and appears in your list."}
      </Text>
      {run.status === "created" && (
        <Row>
          <Button
            icon="play"
            label="Start run"
            busy={start.isPending}
            onPress={() => start.mutate(run.id)}
          />
        </Row>
      )}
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
      title={`${name} on ${run.scenarioName}`}
      subtitle={`${summary.placedServices} of ${summary.services} services placed, ${summary.moves} moves, ${summary.averageDelay ?? "no"} ms average delay`}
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
      <Panel>
        <OutcomeBar summary={summary} />
      </Panel>
      <Viewer trace={trace} player={player} />
    </Screen>
  );
}

function RunActions({ run }: { run: RunInfo }): ReactNode {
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
          icon="download"
          label="Raw metrics"
          busy={saving}
          onPress={save}
        />
      )}
      <Button
        icon="repeat"
        label="Run again"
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
        label="Delete run"
        onPress={() => setAsking(true)}
      />
      <ConfirmSheet
        title="Delete this run?"
        message={
          remove.error?.message ??
          "Its results will be gone for good. The scenario stays."
        }
        action="Delete run"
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
