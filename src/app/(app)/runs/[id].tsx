import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { Whose } from "@/components/Hub";
import { ShareButton } from "@/components/Share";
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
import { translateServer } from "@/i18n/server-messages";
import { RunInfo, RunSummary, queries } from "@/lib/api";
import { useDeleteRun, useRun, useStartRun, useTrace } from "@/lib/data";
import { useAlgorithmNames } from "@/lib/algorithms/names";
import { downloadText, saveTextFile } from "@/lib/files";
import { number } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { TermName } from "@/lib/glossary";
import { useIsWide, useTheme } from "@/lib/theme";
import { Trace, findNotableSteps } from "@/lib/trace";

export default function RunScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const run = useRun(id);
  const trace = useTrace(run.data);
  const nameOf = useAlgorithmNames();
  const wide = useIsWide();

  if (run.data && trace.data) {
    return <FinishedRun key={id} run={run.data} trace={trace.data} />;
  }
  return (
    <Screen
      title={run.data?.scenarioName ?? t("credits.run")}
      subtitle={run.data && nameOf(run.data)}
      actions={run.data && <HeaderActions run={run.data} />}
    >
      <Fetched query={run} loading={t("runs.loadingOne")}>
        {(data) =>
          data.status === "succeeded" ? (
            <Fetched query={trace} loading={t("runs.loadingSteps")}>
              {() => null}
            </Fetched>
          ) : (
            <>
              <UnfinishedRun run={data} />
              {!wide && <RunActions run={data} />}
            </>
          )
        }
      </Fetched>
    </Screen>
  );
}

function UnfinishedRun({ run }: { run: RunInfo }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const start = useStartRun();
  if (run.status === "failed") {
    const line = /^Line (\d+): /.exec(run.error ?? "")?.[1];
    return (
      <>
        <Notice>
          {run.error ? translateServer(run.error) : t("runs.noReason")}
        </Notice>
        <MadeWith run={run} line={line} />
      </>
    );
  }
  return (
    <Panel>
      <Row>
        {run.status !== "created" && <ActivityIndicator color={theme.ink} />}
        <RunStatusText run={run} />
      </Row>
      <Text tone="muted">
        {run.status === "created" ? t("runs.startHere") : t("runs.canLeave")}
      </Text>
      {run.status === "created" && (
        <Row>
          <Button
            icon="play"
            label={t("runs.start", { count: 1 })}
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
  const { t } = useTranslation();
  const player = usePlayer(trace.frames.length);
  const notable = useMemo(() => findNotableSteps(trace), [trace]);
  const name = useAlgorithmNames()(run);
  const { summary } = trace;
  const wide = useIsWide();
  return (
    <Screen
      full
      title={t("common.on", { algorithm: name, scenario: run.scenarioName })}
      actions={<HeaderActions run={run} />}
      footer={
        <Transport
          player={player}
          step={trace.frames[player.index].step}
          lastStep={summary.steps}
          notable={notable}
        />
      }
    >
      <Intro id="viewer">{t("viewer.intro")}</Intro>
      {wide && <MadeWith run={run} />}
      {wide && <Summary summary={summary} />}
      <Viewer trace={trace} player={player}>
        {/* On a phone the map comes first */}
        {!wide && <Summary summary={summary} />}
      </Viewer>
      {!wide && (
        <View style={{ gap: 8, marginTop: 6 }}>
          <MadeWith run={run} />
          <RunActions run={run} />
        </View>
      )}
    </Screen>
  );
}

/** Whose it is, and the exact version and city it used. */
function MadeWith({ run, line }: { run: RunInfo; line?: string }) {
  const { t } = useTranslation();
  return (
    <Row wrap>
      <Whose of={run} />
      <Button
        icon="code"
        label={line ? t("runs.openLine", { line }) : t("runs.openCode")}
        onPress={() =>
          router.push({
            pathname: "/algorithms/[id]",
            params: {
              id: run.algorithmId,
              version: String(run.algorithmVersion),
              ...(line && { line }),
            },
          })
        }
      />
      <Button
        icon="map"
        label={t("runs.openScenario")}
        onPress={() => router.push(`/scenarios/${run.scenarioId}`)}
      />
    </Row>
  );
}

function Summary({ summary }: { summary: RunSummary }) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const numbers: [string, string, TermName][] = [
    [
      t("runs.averageDelay"),
      summary.averageDelay === null
        ? t("common.none")
        : `${number(summary.averageDelay)} ms`,
      "delay",
    ],
    [
      wide ? t("runs.servicesPlaced") : t("runs.heads.placed"),
      t("common.amountOf", {
        used: summary.placedServices,
        total: summary.services,
      }),
      "placed",
    ],
    [t("runs.heads.moves"), String(summary.moves), "moves"],
    [t("runs.power"), `${Math.round(summary.averagePower)} W`, "power"],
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

/** On a phone only sharing fits by the title. The rest is at the end of the page. */
function HeaderActions({ run }: { run: RunInfo }) {
  const wide = useIsWide();
  const share = <ShareRun run={run} />;
  return wide ? <RunActions run={run}>{share}</RunActions> : share;
}

function ShareRun({ run }: { run: RunInfo }) {
  const { t } = useTranslation();
  const algorithm = useAlgorithmNames()(run);
  return (
    <ShareButton
      iconOnly
      kind="run"
      item={run}
      name={t("common.on", { algorithm, scenario: run.scenarioName })}
    />
  );
}

function RunActions({ run, children }: { run: RunInfo; children?: ReactNode }) {
  const { t } = useTranslation();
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
    <Row wrap gap={wide ? 6 : 8}>
      {error && <Notice>{error}</Notice>}
      {run.status === "succeeded" && (
        <Button
          icon="download"
          label={t("runs.rawData")}
          busy={saving}
          onPress={save}
        />
      )}
      <Button
        icon="repeat"
        label={t("runs.simulateAgain")}
        onPress={() =>
          router.push({
            pathname: "/runs/new",
            params: {
              scenarioId: run.scenarioId,
              algorithm: run.algorithmId,
              version: String(run.algorithmVersion),
            },
          })
        }
      />
      {children}
      {run.mine && (
        <Button
          iconOnly={wide}
          icon="trash-2"
          label={t("runs.delete")}
          onPress={() => setAsking(true)}
        />
      )}
      <ConfirmSheet
        title={t("runs.deleteThis")}
        message={remove.error?.message ?? t("runs.deleteText")}
        action={t("runs.delete")}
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
    </Row>
  );
}
