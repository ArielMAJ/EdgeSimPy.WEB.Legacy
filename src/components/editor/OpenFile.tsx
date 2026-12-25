import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Field, Notice, Row, Text } from "../ui";
import { downloadText, pickTextFile } from "@/lib/files";
import { parseScenario } from "@/lib/scenario/json";
import type { Scenario } from "@/lib/scenario/types";

/** A city from a file of the device, or from a link. */
export function OpenFile({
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
    <>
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
    </>
  );
}
