import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { ScenarioEditor } from "@/components/editor/ScenarioEditor";
import { Fetched, Notice, Screen } from "@/components/ui";
import { useSaveScenario, useScenarioFile } from "@/lib/data";

export default function EditScenario() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const scenario = useScenarioFile(id);
  const save = useSaveScenario();
  return (
    <Screen
      full
      title={scenario.data?.info.name ?? t("newRun.scenario")}
      tip="scenario"
    >
      <Fetched query={scenario} loading={t("scenarios.loadingOne")}>
        {({ info, content }) => (
          <>
            {!info.mine && (
              <Notice tone="muted">
                {t("scenarios.notMine", {
                  name: info.ownerName || t("hub.someone"),
                })}
              </Notice>
            )}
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
                  // Of someone else, it becomes a new one
                  { ...(info.mine && { id }), ...draft },
                  { onSuccess: () => router.replace("/scenarios") }
                )
              }
            />
          </>
        )}
      </Fetched>
    </Screen>
  );
}
