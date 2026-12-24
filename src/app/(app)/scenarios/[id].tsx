import { router, useLocalSearchParams } from "expo-router";
import { ScenarioEditor } from "@/components/editor/ScenarioEditor";
import { Fetched, Screen } from "@/components/ui";
import { useSaveScenario, useScenarioFile } from "@/lib/data";

export default function EditScenario() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const scenario = useScenarioFile(id);
  const save = useSaveScenario();
  return (
    <Screen full title={scenario.data?.info.name ?? "Scenario"} tip="scenario">
      <Fetched query={scenario} loading="Loading the scenario">
        {({ info, content }) => (
          <ScenarioEditor
            initial={{
              name: info.name,
              description: info.description,
              content,
            }}
            saving={save.isPending}
            saveError={save.error}
            onSave={(draft) =>
              save.mutate(
                { id, ...draft },
                { onSuccess: () => router.replace("/scenarios") }
              )
            }
          />
        )}
      </Fetched>
    </Screen>
  );
}
