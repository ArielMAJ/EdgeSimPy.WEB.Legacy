import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { CodeDiff } from "@/components/code/CodeDiff";
import {
  Button,
  Choice,
  Fetched,
  Notice,
  Panel,
  Row,
  Select,
  Text,
} from "@/components/ui";
import { countChanges } from "@/lib/algorithms/compare";
import type { Algorithm, AlgorithmVersion } from "@/lib/api";
import { useAlgorithmCode, useAlgorithmVersions } from "@/lib/data";
import { dateAndTime } from "@/lib/format";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";

/** Every version, and what changed between any two of them. */
export function History({
  algorithm,
  onOpen,
}: {
  algorithm: Algorithm;
  onOpen: (version: number) => void;
}) {
  const { t } = useTranslation();
  const versions = useAlgorithmVersions(algorithm.id);
  return (
    <Fetched query={versions} loading={t("algorithms.loadingOne")}>
      {(items) => (
        <Versions
          // A new version is what they want to see
          key={items.length}
          id={algorithm.id}
          versions={items}
          onOpen={onOpen}
        />
      )}
    </Fetched>
  );
}

function Versions({
  id,
  versions,
  onOpen,
}: {
  id: string;
  versions: AlgorithmVersion[];
  onOpen: (version: number) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const wide = useIsWide();
  const [chosen, setChosen] = useState(versions[0].number);
  /** Another one than the previous, when someone chooses it */
  const [other, setOther] = useState<number | null>(null);
  const [layout, setLayout] = useState<"inline" | "split">(
    wide ? "split" : "inline"
  );
  const base = other ?? (chosen > 1 ? chosen - 1 : null);
  const after = useAlgorithmCode(id, chosen);
  const before = useAlgorithmCode(id, base ?? undefined);
  const error = after.error ?? before.error;
  const labelOf = ({ number, note }: AlgorithmVersion) =>
    note ? `v${number}  ${note}` : `v${number}`;

  const list = (
    <Panel style={{ width: wide ? 260 : undefined, gap: 2, padding: 8 }}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t("algorithms.versions")}
      >
        {versions.map((version) => {
          const isChosen = version.number === chosen;
          return (
            <Pressable
              key={version.number}
              accessibilityRole="radio"
              aria-checked={isChosen}
              onPress={() => {
                setChosen(version.number);
                setOther(null);
              }}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 10,
                borderRadius: RADIUS.control,
                backgroundColor: isChosen ? theme.accentSoft : "transparent",
              }}
            >
              <Text kind="strong" numberOfLines={2}>
                {labelOf(version)}
              </Text>
              <Text kind="small" tone="muted">
                {version.createdAt && dateAndTime(version.createdAt)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
  const difference = (
    <Panel style={{ flex: wide ? 1 : undefined, minWidth: 0 }}>
      <Row wrap style={{ justifyContent: "space-between" }}>
        <Text kind="heading">
          {t("algorithms.version", { number: chosen })}
        </Text>
        <Button
          icon="code"
          label={t("algorithms.openVersion")}
          onPress={() => onOpen(chosen)}
        />
      </Row>
      {base === null ? (
        <Text tone="muted">{t("algorithms.first")}</Text>
      ) : (
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            alignItems: wide ? "flex-end" : undefined,
            gap: 12,
          }}
        >
          <View style={{ flex: wide ? 1 : undefined }}>
            <Select
              label={t("algorithms.compareWith")}
              value={base}
              onChange={setOther}
              options={versions
                .filter(({ number }) => number !== chosen)
                .map((version) => ({
                  value: version.number,
                  label: labelOf(version),
                }))}
            />
          </View>
          <View style={{ flex: wide ? 1 : undefined }}>
            <Choice
              name={t("algorithms.history")}
              options={[
                { value: "inline", label: t("algorithms.inline") },
                { value: "split", label: t("algorithms.split") },
              ]}
              value={layout}
              onChange={setLayout}
            />
          </View>
        </View>
      )}
      {error && <Notice>{error.message}</Notice>}
      {base !== null && before.data && after.data && (
        <Difference
          before={before.data.code}
          after={after.data.code}
          layout={layout}
        />
      )}
    </Panel>
  );
  return (
    <View
      style={{
        flexDirection: wide ? "row" : "column",
        alignItems: wide ? "flex-start" : undefined,
        gap: 14,
      }}
    >
      {list}
      {difference}
    </View>
  );
}

function Difference({
  before,
  after,
  layout,
}: {
  before: string;
  after: string;
  layout: "inline" | "split";
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (before === after) {
    return <Text tone="muted">{t("algorithms.noChanges")}</Text>;
  }
  return (
    <>
      <Text tone="muted">
        {t("algorithms.changes", countChanges(before, after))}
      </Text>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.edge,
          borderRadius: RADIUS.control,
          overflow: "hidden",
        }}
      >
        <CodeDiff before={before} after={after} layout={layout} />
      </View>
    </>
  );
}
