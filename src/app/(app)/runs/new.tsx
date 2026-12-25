import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AlgorithmPicker, type Chosen } from "@/components/algorithms/Picker";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { CreditsLeft, credits } from "@/components/Credits";
import { CityPicture } from "@/components/CityPicture";
import { DraftNotice } from "@/components/DraftNotice";
import { Intro } from "@/components/Intro";
import { Reveal } from "@/components/motion";
import { StartHere } from "@/components/StartHere";
import {
  Button,
  Fetched,
  Icon,
  Label,
  Notice,
  NumberField,
  Panel,
  Row,
  Screen,
  Select,
  Text,
  Toggle,
} from "@/components/ui";
import type { Algorithm, ScenarioInfo } from "@/lib/api";
import {
  AVAILABLE,
  useAlgorithms,
  useCurrentUser,
  useScenarioPicture,
  useScenarios,
  useStartRuns,
  useUsage,
} from "@/lib/data";
import { useDraft, useKeepDraft } from "@/lib/drafts";
import { summarize } from "@/lib/scenario/summary";
import { useIsWide } from "@/lib/theme";

export default function NewRun() {
  const { t } = useTranslation();
  const wide = useIsWide();
  const scenarios = useScenarios(AVAILABLE);
  const algorithms = useAlgorithms();
  return (
    <Screen
      title={t("nav.newSimulation")}
      tip="simulation"
      actions={!wide && <CreditsLeft />}
    >
      <Fetched query={scenarios} loading={t("scenarios.loading")}>
        {(items) => {
          const ready = items.filter((scenario) => scenario.ready);
          return ready.length === 0 ? (
            <StartHere />
          ) : (
            <Fetched query={algorithms} loading={t("newRun.loadingAlgorithms")}>
              {(options) => (
                <FormWithDraft scenarios={ready} algorithms={options} />
              )}
            </Fetched>
          );
        }}
      </Fetched>
    </Screen>
  );
}

interface Settings {
  scenarioId: string;
  chosen: Chosen[];
  maxSteps: number;
  seed: number;
  stopWhenPlaced: boolean;
}
interface FormProps {
  scenarios: ScenarioInfo[];
  algorithms: Algorithm[];
}

function FormWithDraft(props: FormProps) {
  const { scenarioId, algorithm, version } = useLocalSearchParams();
  // Only for who comes to simulate the same
  const base = JSON.stringify([scenarioId, algorithm, version]);
  const draft = useDraft<Settings>("run", base);
  const [discarded, setDiscarded] = useState(false);
  if (draft === undefined) return null;
  const stillThere = props.scenarios.some(({ id }) => id === draft?.scenarioId);
  return (
    <Form
      key={String(discarded)}
      {...props}
      base={base}
      restored={stillThere && !discarded ? draft : null}
      onDiscard={() => setDiscarded(true)}
    />
  );
}

function Form({
  scenarios,
  algorithms,
  base,
  restored,
  onDiscard,
}: FormProps & {
  base: string;
  restored: Settings | null;
  onDiscard: () => void;
}) {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    scenarioId?: string;
    algorithm?: string;
    version?: string;
  }>();
  const wide = useIsWide();
  const usage = useUsage().data;
  const left = usage?.credits;
  const atOnce = usage?.runsAtOnce.limit;
  const [initial] = useState<Settings>(() => {
    const { scenarioId, algorithm: id = algorithms[0].id, version } = params;
    const isExample = algorithms.some((example) => example.id === id);
    return {
      scenarioId:
        scenarios.find(({ id }) => id === scenarioId)?.id ?? scenarios[0].id,
      chosen: [
        isExample ? { id } : { id, version: Number(version) || undefined },
      ],
      maxSteps: 60,
      seed: 428956419,
      stopWhenPlaced: false,
    };
  });
  const [settings, setSettings] = useState(restored ?? initial);
  const { scenarioId, chosen, maxSteps, seed, stopWhenPlaced } = settings;
  const change = (part: Partial<Settings>) =>
    setSettings((current) => ({ ...current, ...part }));
  const { forget } = useKeepDraft(
    "run",
    base,
    settings === initial ? null : settings
  );
  const [showMore, setShowMore] = useState(false);
  const start = useStartRuns();
  const scenario = scenarios.find(({ id }) => id === scenarioId);
  const picture = useScenarioPicture(scenario);
  const unconfirmed = useCurrentUser().data?.isEmailConfirmed === false;
  // Admins have null, and don't use them
  const tooFew = typeof left === "number" && left < chosen.length;
  const tooMany = typeof atOnce === "number" && atOnce < chosen.length;

  const submit = () =>
    start.mutate(
      { scenarioId, algorithms: chosen, maxSteps, seed, stopWhenPlaced },
      {
        onSuccess: (ids) => {
          forget();
          router.replace(ids.length === 1 ? `/runs/${ids[0]}` : "/");
        },
      }
    );

  const city = scenario && (
    <View style={{ gap: 8 }}>
      <CityPicture scenario={picture.data} height={wide ? 300 : 150} />
      <Text kind={wide ? "body" : "small"} tone="muted">
        {summarize(scenario)}
      </Text>
    </View>
  );
  const form = (
    <>
      <DraftNotice
        open={!!restored}
        onDiscard={() => {
          forget();
          onDiscard();
        }}
      />
      <Panel>
        <Select
          label={t("newRun.scenario")}
          tip="scenario"
          value={scenarioId}
          onChange={(scenarioId) => change({ scenarioId })}
          options={scenarios.map(({ id, name, mine, ownerName }) => ({
            value: id,
            label:
              mine || !ownerName
                ? name
                : `${name}, ${t("hub.by", { name: ownerName })}`,
          }))}
        />
        {!wide && city}
        <View style={{ gap: 8 }}>
          <Label kind="strong" tip="algorithm">
            {t("newRun.algorithms")}
          </Label>
          <AlgorithmPicker
            examples={algorithms}
            chosen={chosen}
            onChange={(chosen) => change({ chosen })}
          />
        </View>
        <NumberField
          label={t("newRun.steps")}
          tip="steps"
          hint={t("newRun.seconds")}
          value={maxSteps}
          onChange={(maxSteps) => change({ maxSteps })}
          min={1}
          max={2000}
        />
        <Pressable
          accessibilityRole="button"
          aria-expanded={showMore}
          onPress={() => setShowMore(!showMore)}
        >
          <Row gap={4} style={{ minHeight: 28 }}>
            <Icon name={showMore ? "chevron-down" : "chevron-right"} />
            <Text kind="strong">{t("newRun.moreOptions")}</Text>
          </Row>
        </Pressable>
        <Reveal open={showMore} gap={12}>
          <View style={{ gap: 12 }}>
            <NumberField
              label={t("newRun.seed")}
              tip="seed"
              hint={t("newRun.sameSeed")}
              width={104}
              value={seed}
              onChange={(seed) => change({ seed })}
              max={4294967295}
            />
            <Toggle
              label={t("newRun.stopWhenPlaced")}
              tip="stopWhenPlaced"
              value={stopWhenPlaced}
              onChange={(stopWhenPlaced) => change({ stopWhenPlaced })}
            />
          </View>
        </Reveal>
      </Panel>
      {start.error && <Notice>{start.error.message}</Notice>}
      <Row wrap style={{ justifyContent: "space-between" }}>
        <Text
          tone={tooFew || tooMany || unconfirmed ? "danger" : "muted"}
          style={{ flexShrink: 1 }}
        >
          {unconfirmed
            ? t("newRun.confirmFirst")
            : tooMany
              ? t("newRun.tooMany", { limit: atOnce })
              : typeof left !== "number"
                ? ""
                : tooFew
                  ? t("newRun.tooFew", { needed: credits(chosen.length), left })
                  : t("newRun.uses", {
                      amount: chosen.length,
                      left: credits(left),
                    })}
        </Text>
        <Button
          kind="main"
          icon="play"
          label={t("runs.start", { count: Math.max(1, chosen.length) })}
          disabled={!chosen.length || tooFew || tooMany || unconfirmed}
          busy={start.isPending}
          onPress={submit}
        />
      </Row>
      {(tooFew || isAboutLimits(start.error)) && <AskForMore what="limits" />}
    </>
  );

  return (
    <>
      <Intro id="new-simulation">{t("newRun.intro")}</Intro>
      {wide ? (
        <Row gap={14} style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1.15, gap: 14 }}>{form}</View>
          <Panel style={{ flex: 1 }}>
            <Text kind="heading">{scenario?.name}</Text>
            {city}
          </Panel>
        </Row>
      ) : (
        form
      )}
    </>
  );
}
