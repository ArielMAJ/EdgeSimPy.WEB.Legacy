import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useState } from "react";
import { type Draft, ScenarioEditor } from "@/components/editor/ScenarioEditor";
import { Screen } from "@/components/ui";
import { useSaveScenario } from "@/lib/data";
import { useDraft } from "@/lib/drafts";
import { DEFAULT_SETTINGS, buildScenario } from "@/lib/scenario/build";

/** The same page as for a saved city, which begins with one drawn at random. */
export default function NewScenario() {
  const { t } = useTranslation();
  const save = useSaveScenario();
  const restored = useDraft<Draft>("scenario.new", "");
  const [initial] = useState(() => ({
    name: t("scenarios.myCity"),
    description: "",
    content: buildScenario(DEFAULT_SETTINGS),
  }));
  if (restored === undefined) return null;
  return (
    <Screen full title={t("scenarios.new")} tip="scenario">
      <ScenarioEditor
        id="new"
        version=""
        isNew
        initial={initial}
        restored={restored}
        saving={save.isPending}
        saveError={save.error}
        onSave={(city, forget) =>
          save.mutate(city, {
            onSuccess: () => {
              forget();
              router.replace("/scenarios");
            },
          })
        }
      />
    </Screen>
  );
}
