import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useState } from "react";
import { GuidedSetup } from "@/components/editor/GuidedSetup";
import { Intro } from "@/components/Intro";
import { Draft, ScenarioEditor } from "@/components/editor/ScenarioEditor";
import {
  Button,
  Choice,
  Field,
  Notice,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import { useSaveScenario } from "@/lib/data";
import { useDraft } from "@/lib/drafts";
import { downloadText, pickTextFile } from "@/lib/files";
import { parseScenario } from "@/lib/scenario/json";
import type { Scenario } from "@/lib/scenario/types";

type Source = "guided" | "file";

export default function NewScenario() {
  const { t } = useTranslation();
  const [source, setSource] = useState<Source>("guided");
  const [start, setStart] = useState<{
    name: string;
    content: Scenario;
  } | null>(null);
  const save = useSaveScenario();
  const draft = useDraft<Draft>("scenario.new", "");
  const [discarded, setDiscarded] = useState(false);
  const restored = discarded ? null : draft;

  if (restored === undefined) return null;
  const initial = restored ?? (start && { ...start, description: "" });
  if (initial) {
    return (
      <Screen full title={t("scenarios.new")} tip="scenario">
        <ScenarioEditor
          id="new"
          version=""
          initial={initial}
          restored={restored}
          onDiscard={() => {
            setDiscarded(true);
            setStart(null);
          }}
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
  return (
    <Screen full title={t("scenarios.new")} tip="scenario">
      <Intro id="new-scenario">{t("scenarios.introNew")}</Intro>
      <Choice<Source>
        options={[
          { value: "guided", label: t("scenarios.describeCity") },
          { value: "file", label: t("scenarios.bringFile") },
        ]}
        value={source}
        onChange={setSource}
      />
      {source === "guided" ? (
        <GuidedSetup
          onReady={(content) =>
            setStart({ name: t("scenarios.myCity"), content })
          }
        />
      ) : (
        <FromFile onReady={(name, content) => setStart({ name, content })} />
      )}
    </Screen>
  );
}

function FromFile({
  onReady,
}: {
  onReady: (name: string, content: Scenario) => void;
}) {
  const { t } = useTranslation();
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const read = async (
    source: () => Promise<{ name: string; text: string } | null>
  ) => {
    setError(null);
    setBusy(true);
    try {
      const file = await source();
      if (file) {
        onReady(file.name.replace(/\.json$/i, ""), parseScenario(file.text));
      }
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <Text>{t("scenarios.fileText")}</Text>
      <Row>
        <Button
          icon="upload"
          label={t("scenarios.chooseFile")}
          disabled={busy}
          onPress={() => read(pickTextFile)}
        />
      </Row>
      <Field
        label={t("scenarios.orLink")}
        placeholder="https://"
        autoCapitalize="none"
        keyboardType="url"
        value={link}
        onChangeText={setLink}
      />
      <Row>
        <Button
          icon="link"
          label={t("scenarios.openLink")}
          disabled={!/^https?:\/\/\S+$/.test(link.trim())}
          busy={busy}
          onPress={() =>
            read(async () => ({
              name: decodeURIComponent(
                new URL(link.trim()).pathname.split("/").pop() ||
                  t("newRun.scenario")
              ),
              text: await downloadText(link.trim()),
            }))
          }
        />
      </Row>
      {error && <Notice>{error}</Notice>}
    </Panel>
  );
}
