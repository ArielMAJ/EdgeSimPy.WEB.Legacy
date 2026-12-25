import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { Draft, ScenarioEditor } from "@/components/editor/ScenarioEditor";
import { ShareButton } from "@/components/Share";
import { Fetched, Notice, Screen } from "@/components/ui";
import type { ScenarioInfo } from "@/lib/api";
import { useSaveScenario, useScenarioFile } from "@/lib/data";
import { useDraft } from "@/lib/drafts";
import type { Scenario } from "@/lib/scenario/types";

export default function EditScenario() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const scenario = useScenarioFile(id);
  return (
    <Screen
      full
      title={scenario.data?.info.name ?? t("newRun.scenario")}
      tip="scenario"
      actions={
        scenario.data && (
          <ShareButton
            iconOnly
            kind="scenario"
            item={scenario.data.info}
            name={scenario.data.info.name}
          />
        )
      }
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
            <Editor info={info} content={content} />
          </>
        )}
      </Fetched>
    </Screen>
  );
}

function Editor({ info, content }: { info: ScenarioInfo; content: Scenario }) {
  const { id } = info;
  const save = useSaveScenario();
  const restored = useDraft<Draft>(`scenario.${id}`, info.updatedAt);
  if (restored === undefined) return null;
  return (
    <ScenarioEditor
      id={id}
      version={info.updatedAt}
      initial={{ name: info.name, description: info.description, content }}
      restored={restored}
      saving={save.isPending}
      saveError={save.error}
      onSave={(draft, forget) =>
        save.mutate(
          // Of someone else, it becomes a new one
          { ...(info.mine && { id }), ...draft },
          {
            onSuccess: () => {
              forget();
              router.replace("/scenarios");
            },
          }
        )
      }
    />
  );
}
