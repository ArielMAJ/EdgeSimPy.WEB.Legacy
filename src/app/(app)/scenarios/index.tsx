import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  HubBar,
  NothingHere,
  Whose,
  isAllMine,
  useHub,
} from "@/components/Hub";
import { ShareButton } from "@/components/Share";
import { Intro } from "@/components/Intro";
import { CityPicture } from "@/components/CityPicture";
import { StartHere } from "@/components/StartHere";
import {
  Button,
  ConfirmSheet,
  Fetched,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import type { ScenarioInfo } from "@/lib/api";
import {
  useDeleteScenario,
  useScenarioPicture,
  useScenarios,
} from "@/lib/data";
import { summarize } from "@/lib/scenario/summary";
import { useIsWide } from "@/lib/theme";
import { Failed } from "@/components/Toasts";

const MAX_PICTURES = 12;
const create = () => router.push("/scenarios/new");

export default function Scenarios() {
  const { t } = useTranslation();
  const wide = useIsWide();
  const hub = useHub();
  const scenarios = useScenarios(hub.listed);
  // The same in every list, so that it does not come and go with the one that is chosen
  const isNew = useScenarios().data?.length === 0;
  const remove = useDeleteScenario();
  const [removing, setRemoving] = useState<ScenarioInfo | null>(null);
  return (
    <Screen
      title={t("nav.scenarios")}
      tip="scenario"
      actions={
        <Button
          kind="main"
          icon="plus"
          label={t("scenarios.new")}
          onPress={create}
        />
      }
    >
      {isNew && <StartHere />}
      <Fetched query={scenarios} loading={t("scenarios.loading")}>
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
              {!isNew && <Intro id="scenarios">{t("scenarios.intro")}</Intro>}
              <HubBar hub={hub} />
              <View
                style={{
                  flexDirection: wide ? "row" : "column",
                  flexWrap: wide ? "wrap" : "nowrap",
                  gap: 14,
                }}
              >
                {items.map((scenario, index) => (
                  <ScenarioCard
                    key={scenario.id}
                    scenario={scenario}
                    // Each picture is a file to download
                    drawn={index < MAX_PICTURES}
                    onRemove={() => setRemoving(scenario)}
                  />
                ))}
              </View>
            </>
          )
        }
      </Fetched>
      <View>
        <Failed error={remove.error} />
        <ConfirmSheet
          title={t("scenarios.deleteThis", { name: removing?.name })}
          message={t("scenarios.deleteText")}
          action={t("scenarios.delete")}
          open={!!removing}
          busy={remove.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            remove.mutate(removing!.id, { onSuccess: () => setRemoving(null) })
          }
        />
      </View>
    </Screen>
  );
}

function ScenarioCard({
  scenario,
  drawn,
  onRemove,
}: {
  scenario: ScenarioInfo;
  drawn: boolean;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const picture = useScenarioPicture(
    drawn && scenario.ready ? scenario : undefined
  );
  return (
    <Panel
      style={{
        // Three in a row, whatever is in the last one
        width: wide ? "31.8%" : undefined,
        padding: 12,
      }}
    >
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push(`/scenarios/${scenario.id}`)}
        style={{ gap: 10, flexGrow: 1 }}
      >
        <CityPicture scenario={picture.data} height={wide ? 150 : 130} />
        <View style={{ gap: 2, paddingHorizontal: 2 }}>
          <Text kind="heading" numberOfLines={1}>
            {scenario.name}
          </Text>
          <Text kind="small" tone="muted">
            {summarize(scenario)}
          </Text>
          <Whose of={scenario} />
          {!!scenario.description && (
            <Text kind="small" tone="muted" numberOfLines={2}>
              {scenario.description}
            </Text>
          )}
        </View>
      </Pressable>
      <Row>
        <View style={{ flex: 1 }}>
          <Button
            icon="play"
            label={t("scenarios.simulate")}
            disabled={!scenario.ready}
            onPress={() =>
              router.push({
                pathname: "/runs/new",
                params: { scenarioId: scenario.id },
              })
            }
          />
        </View>
        <ShareButton
          iconOnly
          kind="scenario"
          item={scenario}
          name={scenario.name}
        />
        {scenario.mine && (
          <Button
            iconOnly
            icon="trash-2"
            label={t("scenarios.deleteOne", { name: scenario.name })}
            onPress={onRemove}
          />
        )}
      </Row>
    </Panel>
  );
}
