import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { Actions } from "@/components/algorithms/Actions";
import { History } from "@/components/algorithms/History";
import { Workbench } from "@/components/algorithms/Workbench";
import { Whose } from "@/components/Hub";
import { PaperDetails } from "@/components/Paper";
import { Reveal } from "@/components/motion";
import {
  Button,
  Choice,
  Fetched,
  Icon,
  Notice,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import { useDescribe } from "@/lib/algorithms/names";
import { useDraft } from "@/lib/drafts";
import type { Algorithm, Paper } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import {
  useAlgorithm,
  useAlgorithmCode,
  useCreateAlgorithm,
  useSaveVersion,
} from "@/lib/data";

export default function AlgorithmScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const algorithm = useAlgorithm(id);
  return (
    <Screen
      full
      title={algorithm.data?.name ?? t("nav.algorithms")}
      actions={algorithm.data && <Actions algorithm={algorithm.data} />}
    >
      <Fetched query={algorithm} loading={t("algorithms.loadingOne")}>
        {(data) => <Content key={id} algorithm={data} />}
      </Fetched>
    </Screen>
  );
}

/** Of who wrote the code before, which stays with it. */
function License({ of: { license, sourceUrl } }: { of: Algorithm }) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (!sourceUrl?.startsWith("https://")) {
    return (
      <Text kind="small" tone="muted">
        {license}
      </Text>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t("algorithms.licenseLink", { license })}
      hitSlop={10}
      onPress={() => Linking.openURL(sourceUrl)}
      style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
    >
      <Icon name="external-link" size={12} color={theme.accent} />
      <Text kind="small" style={{ color: theme.accent }}>
        {license}
      </Text>
    </Pressable>
  );
}

/** Closed, so that the code comes first. */
function PaperBox({ paper }: { paper: Paper }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Panel style={{ paddingVertical: 10, gap: 10 }}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
        style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      >
        <Icon name="book-open" size={15} />
        <Text style={{ flex: 1 }} numberOfLines={1}>
          <Text kind="strong">{t("paper.name")}: </Text>
          {paper.title}
        </Text>
        <Icon name={isOpen ? "chevron-up" : "chevron-down"} />
      </Pressable>
      <Reveal open={isOpen} gap={10}>
        <PaperDetails paper={paper} />
      </Reveal>
    </Panel>
  );
}

function Content({ algorithm }: { algorithm: Algorithm }) {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ version?: string; line?: string }>();
  const [tab, setTab] = useState<"code" | "history">("code");
  const asked = Number(params.version) || algorithm.latestVersion;
  const isOld = asked !== algorithm.latestVersion;
  const description = useDescribe()(algorithm);
  return (
    <>
      {(!!description || algorithm.basedOn || !algorithm.mine) && (
        <View style={{ gap: 3 }}>
          {!!description && <Text tone="muted">{description}</Text>}
          <Row gap={12} wrap>
            <Whose of={algorithm} />
            {algorithm.basedOn && (
              <Text kind="small" tone="muted">
                {t("algorithms.basedOn", { name: algorithm.basedOn })}
              </Text>
            )}
            {algorithm.license && <License of={algorithm} />}
          </Row>
        </View>
      )}
      {algorithm.isWaiting && (
        <Row gap={6}>
          <Icon name="clock" size={13} />
          <Text kind="small" tone="muted" style={{ flex: 1 }}>
            {t("publish.waitingHere")}
          </Text>
        </Row>
      )}
      {algorithm.paper && <PaperBox paper={algorithm.paper} />}
      {algorithm.isExample && algorithm.mine && (
        <Notice tone="muted">{t("algorithms.standardAdmin")}</Notice>
      )}
      <View style={{ maxWidth: 380 }}>
        <Choice
          name={algorithm.name}
          options={[
            { value: "code", label: t("algorithms.code") },
            { value: "history", label: t("algorithms.history") },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === "history" ? (
        <History
          algorithm={algorithm}
          onOpen={(version) => {
            router.setParams({ version: String(version), line: undefined });
            setTab("code");
          }}
        />
      ) : (
        <>
          {!isOld && !algorithm.mine && <CopyToChange algorithm={algorithm} />}
          {isOld && <OldVersion algorithm={algorithm} version={asked} />}
          <Code
            // A saved version keeps what is open, and another one replaces it
            key={isOld ? asked : "last"}
            algorithm={algorithm}
            version={asked}
            line={Number(params.line) || undefined}
          />
        </>
      )}
    </>
  );
}

function Code({
  algorithm,
  version,
  line,
}: {
  algorithm: Algorithm;
  version: number;
  line?: number;
}) {
  const { t } = useTranslation();
  // The one it opened with. The ones saved from here don't start the editor again
  const [first] = useState(version);
  const saved = useAlgorithmCode(algorithm.id, first);
  const draft = useDraft<string>(`algorithm.${algorithm.id}`, String(first));
  const readOnly = !algorithm.mine || version !== algorithm.latestVersion;
  if (draft === undefined) return null;
  return (
    <Fetched query={saved} loading={t("algorithms.loadingEditor")}>
      {({ code }) => (
        <Workbench
          algorithm={algorithm}
          version={first}
          code={code}
          draft={(!readOnly && draft) || undefined}
          readOnly={readOnly}
          line={line}
        />
      )}
    </Fetched>
  );
}

function CopyToChange({ algorithm }: { algorithm: Algorithm }) {
  const { t } = useTranslation();
  const code = useAlgorithmCode(algorithm.id, algorithm.latestVersion);
  const create = useCreateAlgorithm();
  const description = useDescribe()(algorithm);
  return (
    <>
      <Row wrap>
        <Text tone="muted" style={{ flexShrink: 1 }}>
          {t("algorithms.copyToChange")}
        </Text>
        <Button
          icon="copy"
          label={t("algorithms.copy")}
          disabled={!code.data}
          busy={create.isPending}
          onPress={() =>
            create.mutate(
              {
                input: {
                  name: t("algorithms.copyName", {
                    name: algorithm.name,
                  }).slice(0, 120),
                  description,
                  code: code.data!.code,
                  basedOn: t("algorithms.withVersion", {
                    name: algorithm.name,
                    version: algorithm.latestVersion,
                  }),
                },
              },
              { onSuccess: ({ id }) => router.push(`/algorithms/${id}`) }
            )
          }
        />
      </Row>
      {create.error && <Notice>{create.error.message}</Notice>}
    </>
  );
}

function OldVersion({
  algorithm,
  version,
}: {
  algorithm: Algorithm;
  version: number;
}) {
  const { t } = useTranslation();
  const code = useAlgorithmCode(algorithm.id, version);
  const save = useSaveVersion();
  const openLast = () =>
    router.setParams({ version: undefined, line: undefined });
  return (
    <>
      <Notice tone="muted">
        {t("algorithms.oldVersion", {
          number: version,
          last: algorithm.latestVersion,
        })}
      </Notice>
      <Row wrap>
        <Button label={t("algorithms.openLast")} onPress={openLast} />
        {algorithm.mine && (
          <Button
            icon="rotate-ccw"
            label={t("algorithms.restore")}
            disabled={!code.data}
            busy={save.isPending}
            onPress={() =>
              save.mutate(
                {
                  id: algorithm.id,
                  input: {
                    code: code.data!.code,
                    note: t("algorithms.restored", { number: version }),
                    basedOnVersion: algorithm.latestVersion,
                  },
                },
                { onSuccess: openLast }
              )
            }
          />
        )}
      </Row>
      {save.error && <Notice>{save.error.message}</Notice>}
    </>
  );
}
