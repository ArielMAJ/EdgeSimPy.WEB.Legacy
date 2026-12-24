import { router } from "expo-router";
import { useState } from "react";
import { GuidedSetup } from "@/components/editor/GuidedSetup";
import { Intro } from "@/components/Intro";
import { ScenarioEditor } from "@/components/editor/ScenarioEditor";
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
import { downloadText, pickTextFile } from "@/lib/files";
import { parseScenario } from "@/lib/scenario/json";
import type { Scenario } from "@/lib/scenario/types";

type Source = "guided" | "file";

export default function NewScenario() {
  const [source, setSource] = useState<Source>("guided");
  const [start, setStart] = useState<{
    name: string;
    content: Scenario;
  } | null>(null);
  const save = useSaveScenario();

  if (start) {
    return (
      <Screen full title="New scenario" tip="scenario">
        <ScenarioEditor
          initial={{ ...start, description: "" }}
          saving={save.isPending}
          saveError={save.error}
          onSave={(draft) =>
            save.mutate(draft, {
              onSuccess: () => router.replace("/scenarios"),
            })
          }
        />
      </Screen>
    );
  }
  return (
    <Screen full title="New scenario" tip="scenario">
      <Intro id="new-scenario">
        Describe the city and see it on the map as you change it. Then you can
        adjust every server and user one by one.
      </Intro>
      <Choice<Source>
        options={[
          { value: "guided", label: "Describe a city" },
          { value: "file", label: "Bring a file" },
        ]}
        value={source}
        onChange={setSource}
      />
      {source === "guided" ? (
        <GuidedSetup
          onReady={(content) => setStart({ name: "My city", content })}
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
      <Text>
        If you already use EdgeSimPy, bring one of its datasets, in JSON.
      </Text>
      <Row>
        <Button
          icon="upload"
          label="Choose a file"
          disabled={busy}
          onPress={() => read(pickTextFile)}
        />
      </Row>
      <Field
        label="Or its link"
        placeholder="https://"
        autoCapitalize="none"
        keyboardType="url"
        value={link}
        onChangeText={setLink}
      />
      <Row>
        <Button
          icon="link"
          label="Open link"
          disabled={!/^https?:\/\/\S+$/.test(link.trim())}
          busy={busy}
          onPress={() =>
            read(async () => ({
              name: decodeURIComponent(
                new URL(link.trim()).pathname.split("/").pop() || "Scenario"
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
