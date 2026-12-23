import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { CreditsLeft, credits } from "@/components/Credits";
import { Intro } from "@/components/Intro";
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
  useAlgorithms,
  useCurrentUser,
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
      narrow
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
  const params = useLocalSearchParams<{ scenarioId?: string }>();
  const left = useUsage().data?.credits;
  const [scenarioId, setScenarioId] = useState(
    scenarios.find(({ id }) => id === params.scenarioId)?.id ?? scenarios[0].id
  );
  const [chosen, setChosen] = useState([algorithms[0]?.id]);
  const [maxSteps, setMaxSteps] = useState(60);
  const [seed, setSeed] = useState(428956419);
  const [stopWhenPlaced, setStopWhenPlaced] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const start = useStartRuns();
  const scenario = scenarios.find(({ id }) => id === scenarioId);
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

  return (
    <>
      <Intro id="new-simulation">
        Choose a city and who decides where its services run. Mark both
        algorithms to see which one does better in the same city.
      </Intro>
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
        {scenario && (
          <Text kind="small" tone="muted">
            {summarize(scenario)}
          </Text>
        )}
        <View>
          <Label kind="strong" tip="algorithm">
            Algorithms
          </Label>
          {algorithms.map((algorithm) => (
            <Toggle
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
        {showMore && (
          <>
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
          </>
        )}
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
}
