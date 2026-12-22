import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Button,
  Empty,
  Fetched,
  Notice,
  NumberField,
  Panel,
  Screen,
  Select,
  Text,
  Toggle,
} from "@/components/ui";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import type { Algorithm, ScenarioInfo } from "@/lib/api";
import { useAlgorithms, useScenarios, useStartRuns } from "@/lib/data";

export default function NewRun() {
  const scenarios = useScenarios();
  const algorithms = useAlgorithms();
  return (
    <Screen
      narrow
      title="New run"
      subtitle="Choose more than one algorithm to compare them on the same scenario."
    >
      <Fetched query={scenarios} loading="Loading your scenarios">
        {(items) => {
          const ready = items.filter((scenario) => scenario.ready);
          return ready.length === 0 ? (
            <Empty
              title="You need a scenario first"
              message="It describes the city: its network, servers, users and services."
            >
              <Button
                kind="main"
                icon="map"
                label="Create a scenario"
                onPress={() => router.replace("/scenarios/new")}
              />
            </Empty>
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
  const [scenarioId, setScenarioId] = useState(
    scenarios.find(({ id }) => id === params.scenarioId)?.id ?? scenarios[0].id
  );
  const [chosen, setChosen] = useState([algorithms[0]?.id]);
  const [maxSteps, setMaxSteps] = useState(60);
  const [seed, setSeed] = useState(428956419);
  const [stopWhenPlaced, setStopWhenPlaced] = useState(false);
  const start = useStartRuns();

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
      <Panel>
        <Select
          label="Scenario"
          value={scenarioId}
          onChange={setScenarioId}
          options={scenarios.map(({ id, name }) => ({
            value: id,
            label: name,
          }))}
        />
      </Panel>
      <Panel>
        <Text kind="heading">Algorithms</Text>
        {algorithms.map((algorithm) => (
          <Toggle
            key={algorithm.id}
            label={algorithm.name}
            hint={algorithm.description}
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
      </Panel>
      <Panel>
        <NumberField
          label="Steps"
          hint="Each step is one simulated second"
          value={maxSteps}
          onChange={setMaxSteps}
          min={1}
          max={2000}
        />
        <NumberField
          label="Seed"
          hint="The same seed gives the same result"
          value={seed}
          onChange={setSeed}
          max={4294967295}
        />
        <Toggle
          label="Stop once every service has a server"
          hint="Leave it off to see what happens afterwards"
          value={stopWhenPlaced}
          onChange={setStopWhenPlaced}
        />
      </Panel>
      {start.error && <Notice>{start.error.message}</Notice>}
      {isAboutLimits(start.error) && <AskForMore what="limits" />}
      <Button
        kind="main"
        icon="play"
        label={chosen.length > 1 ? `Start ${chosen.length} runs` : "Start run"}
        disabled={!chosen.length}
        busy={start.isPending}
        onPress={submit}
      />
    </>
  );
}
