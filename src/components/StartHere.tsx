import { router } from "expo-router";
import { useSaveScenario } from "@/lib/data";
import { DEFAULT_SETTINGS, buildScenario } from "@/lib/scenario/build";
import { AskForMore, isAboutLimits } from "./AskForMore";
import { Button, Empty, Notice, Row } from "./ui";

/** The first thing someone new sees: a result in two taps, or their own city. */
export function StartHere() {
  const save = useSaveScenario();
  const tryExample = () =>
    save.mutate(
      {
        name: "Example city",
        description: "A small city to see how everything works",
        content: buildScenario(DEFAULT_SETTINGS),
      },
      {
        onSuccess: (scenarioId) =>
          router.push({ pathname: "/runs/new", params: { scenarioId } }),
      }
    );
  return (
    <>
      <Empty
        title="Start here"
        message="Here you test algorithms that decide on which servers of a city the apps of its users run. First you need a city, which we call a scenario. The example is ready to use, with 6 servers, a cloud and 20 users."
      >
        {save.error && <Notice>{save.error.message}</Notice>}
        <Row wrap>
          <Button
            kind="main"
            icon="zap"
            label="Try the example city"
            busy={save.isPending}
            onPress={tryExample}
          />
          <Button
            icon="map"
            label="Create my own"
            onPress={() => router.push("/scenarios/new")}
          />
          <Button
            icon="help-circle"
            label="Read the guide"
            onPress={() => router.push("/guide")}
          />
        </Row>
      </Empty>
      {isAboutLimits(save.error) && <AskForMore what="limits" />}
    </>
  );
}
