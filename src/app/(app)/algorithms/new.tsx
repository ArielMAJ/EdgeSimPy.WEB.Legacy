import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import {
  Button,
  Choice,
  Fetched,
  Field,
  Notice,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import { BLANK } from "@/lib/algorithms/blank";
import type { Algorithm } from "@/lib/api";
import {
  useAlgorithmCode,
  useAlgorithms,
  useCreateAlgorithm,
} from "@/lib/data";
import { pickTextFile } from "@/lib/files";

export default function NewAlgorithm() {
  const { t } = useTranslation();
  const examples = useAlgorithms();
  return (
    <Screen title={t("algorithms.new")} tip="algorithm">
      <Fetched query={examples} loading={t("algorithms.loading")}>
        {(items) => <Form examples={items} />}
      </Fetched>
    </Screen>
  );
}

function Form({ examples }: { examples: Algorithm[] }) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [from, setFrom] = useState("blank");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const create = useCreateAlgorithm();
  const example = examples.find(({ id }) => id === from);
  const copied = useAlgorithmCode(example?.id, example?.latestVersion);
  const code =
    from === "blank" ? BLANK : from === "file" ? file?.text : copied.data?.code;

  const choose = async () => {
    const chosen = await pickTextFile(["text/x-python", "text/plain", ".py"]);
    if (!chosen) return;
    setFile(chosen);
    if (!name) setName(chosen.name.replace(/\.\w+$/, ""));
  };

  return (
    <>
      <Panel style={{ maxWidth: 640, width: "100%", alignSelf: "center" }}>
        <Field
          label={t("algorithms.name")}
          maxLength={120}
          value={name}
          onChangeText={setName}
        />
        <Field
          label={t("algorithms.description")}
          placeholder={t("algorithms.descriptionHint")}
          maxLength={2000}
          value={description}
          onChangeText={setDescription}
        />
        <Choice
          label={t("algorithms.startFrom")}
          options={[
            { value: "blank", label: t("algorithms.blank") },
            ...examples.map(({ id, name: label }) => ({ value: id, label })),
            { value: "file", label: t("algorithms.file") },
          ]}
          value={from}
          onChange={setFrom}
        />
        {from === "file" && (
          <Row>
            <Button
              icon="upload"
              label={file?.name ?? t("algorithms.chooseFile")}
              onPress={choose}
            />
            <Text tone="muted" style={{ flex: 1 }}>
              {t("algorithms.fileText")}
            </Text>
          </Row>
        )}
        {(create.error || copied.error) && (
          <Notice>{(create.error ?? copied.error)!.message}</Notice>
        )}
        <Row style={{ justifyContent: "flex-end" }}>
          <Button
            kind="main"
            icon="code"
            label={t("algorithms.create")}
            disabled={!name.trim() || !code}
            busy={create.isPending}
            onPress={() =>
              create.mutate(
                {
                  input: {
                    name,
                    description,
                    code: code!,
                    ...(example && { basedOn: example.name }),
                  },
                },
                { onSuccess: ({ id }) => router.replace(`/algorithms/${id}`) }
              )
            }
          />
        </Row>
      </Panel>
      {isAboutLimits(create.error) && <AskForMore what="limits" />}
    </>
  );
}
