import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Whose } from "@/components/Hub";
import { Button, OptionCard, Row, Select, Text } from "@/components/ui";
import { useDescribe } from "@/lib/algorithms/names";
import type { Algorithm } from "@/lib/api";
import {
  AVAILABLE,
  useAlgorithmVersions,
  useSavedAlgorithms,
} from "@/lib/data";
import { isTerm } from "@/lib/glossary";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";

export interface Chosen {
  id: string;
  /** Empty for examples, which have only the current one */
  version?: number;
}

/** Examples to tick, and any algorithm of people, even twice with other versions. */
export function AlgorithmPicker({
  examples,
  chosen,
  onChange,
}: {
  examples: Algorithm[];
  chosen: Chosen[];
  onChange: (chosen: Chosen[]) => void;
}) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const describe = useDescribe();
  const saved = useSavedAlgorithms(AVAILABLE).data ?? [];
  const without = (index: number) => chosen.filter((_, at) => at !== index);

  const add = (id: string) => {
    const { latestVersion } = saved.find((algorithm) => algorithm.id === id)!;
    const used = chosen
      .filter((other) => other.id === id)
      .map(({ version }) => version);
    // Again, it is to compare it with an older version
    let version = latestVersion;
    while (version > 1 && used.includes(version)) version--;
    if (!used.includes(version)) onChange([...chosen, { id, version }]);
  };

  return (
    <View style={{ gap: 10 }}>
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          flexWrap: wide ? "wrap" : undefined,
          gap: 10,
        }}
      >
        {examples.map((algorithm) => (
          <OptionCard
            key={algorithm.id}
            label={algorithm.name}
            hint={describe(algorithm)}
            tip={isTerm(algorithm.id) ? algorithm.id : undefined}
            value={chosen.some(({ id }) => id === algorithm.id)}
            onChange={(on) =>
              onChange(
                on
                  ? [...chosen, { id: algorithm.id }]
                  : chosen.filter(({ id }) => id !== algorithm.id)
              )
            }
          />
        ))}
      </View>
      {chosen.map((one, index) => {
        const algorithm = saved.find(({ id }) => id === one.id);
        return (
          algorithm && (
            <Saved
              key={`${one.id}-${index}`}
              algorithm={algorithm}
              version={one.version ?? algorithm.latestVersion}
              onVersion={(version) =>
                onChange(
                  chosen.map((it, at) =>
                    at === index ? { ...it, version } : it
                  )
                )
              }
              onRemove={() => onChange(without(index))}
            />
          )
        );
      })}
      {saved.length > 0 && (
        <Select
          label={t("newRun.addAlgorithm")}
          placeholder={t("newRun.chooseAlgorithm")}
          value={null}
          onChange={add}
          options={saved.map(({ id, name, mine, ownerName }) => ({
            value: id,
            label:
              mine || !ownerName
                ? name
                : `${name}, ${t("hub.by", { name: ownerName })}`,
          }))}
        />
      )}
    </View>
  );
}

function Saved({
  algorithm,
  version,
  onVersion,
  onRemove,
}: {
  algorithm: Algorithm;
  version: number;
  onVersion: (version: number) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id, name } = algorithm;
  const versions = useAlgorithmVersions(id).data;
  return (
    <View
      style={{
        gap: 8,
        padding: 14,
        borderRadius: RADIUS.control + 2,
        borderWidth: 2,
        borderColor: theme.accent,
        backgroundColor: theme.accentSoft,
      }}
    >
      <Row>
        <View style={{ flex: 1, gap: 2 }}>
          <Text kind="heading" numberOfLines={1}>
            {name}
          </Text>
          <Whose of={algorithm} />
        </View>
        <Button
          iconOnly
          icon="x"
          label={t("newRun.removeAlgorithm", { name })}
          onPress={onRemove}
        />
      </Row>
      <Select
        label={t("newRun.versionOf", { name })}
        value={version}
        onChange={onVersion}
        options={(versions ?? [{ number: version, note: "" }]).map(
          ({ number, note }) => ({
            value: number,
            label: note
              ? `${t("algorithms.version", { number })}  ${note}`
              : t("algorithms.version", { number }),
          })
        )}
      />
    </View>
  );
}
