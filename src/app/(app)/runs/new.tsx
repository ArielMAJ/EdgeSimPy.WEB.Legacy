import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { CreditsLeft, credits } from "@/components/Credits";
import { CityPicture } from "@/components/CityPicture";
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
  OptionCard,
  Panel,
  Row,
  Screen,
  Select,
  Text,
  Toggle,
} from "@/components/ui";
import type { Algorithm, ScenarioInfo } from "@/lib/api";
import {
  useAlgorithms,
  useCurrentUser,
  useScenarioPicture,
  useScenarios,
  useStartRuns,
  useUsage,
} from "@/lib/data";
import { GLOSSARY, TermName } from "@/lib/glossary";
import { summarize } from "@/lib/scenario/summary";
import { useIsWide } from "@/lib/theme";

export default function NewRun() {
  const wide = useIsWide();
  const scenarios = useScenarios();
  const algorithms = useAlgorithms();
  return (
    <Screen
      title="New simulation"
      tip="simulation"
      actions={!wide && <CreditsLeft />}
    >
      <Fetched query={scenarios} loading="Loading your scenarios">
        {(items) => {
          const ready = items.filter((scenario) => scenario.ready);
          return ready.length === 0 ? (
            <StartHere />
          ) : (
            <Fetched query={algorithms} loading="Loading the algorithms">
              {(options) => <Form scenarios={ready} algorithms={options} />}
            </Fetched>
          );
        }}
      </Fetched>
    </Screen>
  );
}

function Form({
  scenarios,
  algorithms,
}: {
  scenarios: ScenarioInfo[];
  algorithms: Algorithm[];
}) {
  const params = useLocalSearchParams<{
    scenarioId?: string;
    algorithm?: string;
  }>();
  const wide = useIsWide();
  const left = useUsage().data?.credits;
  const [scenarioId, setScenarioId] = useState(
    scenarios.find(({ id }) => id === params.scenarioId)?.id ?? scenarios[0].id
  );
  const [chosen, setChosen] = useState([
    algorithms.find(({ id }) => id === params.algorithm)?.id ??
      algorithms[0]?.id,
  ]);
  const [maxSteps, setMaxSteps] = useState(60);
  const [seed, setSeed] = useState(428956419);
  const [stopWhenPlaced, setStopWhenPlaced] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const start = useStartRuns();
  const scenario = scenarios.find(({ id }) => id === scenarioId);
  const picture = useScenarioPicture(scenario);
  const unconfirmed = useCurrentUser().data?.isEmailConfirmed === false;
  // Admins have null, and don't use them
  const tooFew = typeof left === "number" && left < chosen.length;

  const submit = () =>
    start.mutate(
      { scenarioId, algorithms: chosen, maxSteps, seed, stopWhenPlaced },
      {
        onSuccess: (ids) =>
          ids.length === 1
            ? router.replace(`/runs/${ids[0]}`)
            : router.replace("/"),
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
      <Panel>
        <Select
          label="Scenario"
          tip="scenario"
          value={scenarioId}
          onChange={setScenarioId}
          options={scenarios.map(({ id, name }) => ({
            value: id,
            label: name,
          }))}
        />
        {!wide && city}
        <View style={{ gap: 8 }}>
          <Label kind="strong" tip="algorithm">
            Algorithms
          </Label>
          <View style={{ flexDirection: wide ? "row" : "column", gap: 10 }}>
            {algorithms.map((algorithm) => (
              <OptionCard
                key={algorithm.id}
                label={algorithm.name}
                hint={algorithm.description}
                tip={
                  algorithm.id in GLOSSARY
                    ? (algorithm.id as TermName)
                    : undefined
                }
                value={chosen.includes(algorithm.id)}
                onChange={(on) =>
                  setChosen((current) =>
                    on
                      ? [...current, algorithm.id]
                      : current.filter((id) => id !== algorithm.id)
                  )
                }
              />
            ))}
          </View>
        </View>
        <NumberField
          label="Steps"
          tip="steps"
          hint="Simulated seconds"
          value={maxSteps}
          onChange={setMaxSteps}
          min={1}
          max={2000}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showMore }}
          onPress={() => setShowMore(!showMore)}
        >
          <Row gap={4} style={{ minHeight: 28 }}>
            <Icon name={showMore ? "chevron-down" : "chevron-right"} />
            <Text kind="strong">More options</Text>
          </Row>
        </Pressable>
        <Reveal open={showMore} gap={12}>
          <View style={{ gap: 12 }}>
            <NumberField
              label="Seed"
              tip="seed"
              hint="The same seed gives the same result"
              width={104}
              value={seed}
              onChange={setSeed}
              max={4294967295}
            />
            <Toggle
              label="Stop when every service has a server"
              tip="stopWhenPlaced"
              value={stopWhenPlaced}
              onChange={setStopWhenPlaced}
            />
          </View>
        </Reveal>
      </Panel>
      {start.error && <Notice>{start.error.message}</Notice>}
      <Row wrap style={{ justifyContent: "space-between" }}>
        <Text
          tone={tooFew || unconfirmed ? "danger" : "muted"}
          style={{ flexShrink: 1 }}
        >
          {unconfirmed
            ? "Confirm your email to start."
            : typeof left !== "number"
              ? ""
              : tooFew
                ? `You need ${credits(chosen.length)} and have ${left}.`
                : `Uses ${chosen.length} of your ${credits(left)}.`}
        </Text>
        <Button
          kind="main"
          icon="play"
          label={
            chosen.length > 1
              ? `Start ${chosen.length} simulations`
              : "Start simulation"
          }
          disabled={!chosen.length || tooFew || unconfirmed}
          busy={start.isPending}
          onPress={submit}
        />
      </Row>
      {(tooFew || isAboutLimits(start.error)) && <AskForMore what="limits" />}
    </>
  );

  return (
    <>
      <Intro id="new-simulation">
        Choose a city and who decides where its services run. Mark both
        algorithms to see which one does better in the same city.
      </Intro>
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
