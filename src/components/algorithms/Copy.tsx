import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { Failed } from "@/components/Toasts";
import { Button, Field, Row, Text } from "@/components/ui";
import { useDescribe } from "@/lib/algorithms/names";
import type { Algorithm } from "@/lib/api";
import { useAlgorithmCode, useCreateAlgorithm } from "@/lib/data";
import { toast } from "@/lib/toasts";
import { Changes } from "./Changes";

/**
 * Whether what someone saves is a new version. The ones that come with the app only change
 * where their code is, also for admins, and the ones of others are only read.
 */
export const isOwn = ({ mine, isExample }: Algorithm) => mine && !isExample;

/** The same limit as in the services */
const LONGEST = { name: 120, note: 200 };

/** Makes an algorithm of who asks, from one version of another. */
function useMakeCopy(algorithm: Algorithm, version: number) {
  const { t } = useTranslation();
  const create = useCreateAlgorithm();
  const description = useDescribe()(algorithm);
  const from = t("algorithms.withVersion", { name: algorithm.name, version });
  return {
    from,
    error: create.error,
    isPending: create.isPending,
    /** With the note that stays in its history */
    make: (
      code: string,
      note: string,
      name: string,
      onDone: (copy: Algorithm) => void
    ) =>
      create.mutate(
        {
          input: {
            name: name.trim().slice(0, LONGEST.name),
            description,
            code,
            note: note.slice(0, LONGEST.note),
            basedOn: from,
          },
        },
        {
          onSuccess: (copy) => {
            toast.show(t("algorithms.copied", { from }), "info");
            onDone(copy);
          },
        }
      ),
  };
}

const useCopyName = ({ name }: Algorithm) => {
  const { t } = useTranslation();
  return t("algorithms.copyName", { name }).slice(0, LONGEST.name);
};

/** The version as it is. */
export function CopyButton({
  algorithm,
  version,
}: {
  algorithm: Algorithm;
  version: number;
}) {
  const { t } = useTranslation();
  const code = useAlgorithmCode(algorithm.id, version);
  const name = useCopyName(algorithm);
  const { from, error, isPending, make } = useMakeCopy(algorithm, version);
  return (
    <>
      <Button
        icon="copy"
        label={t("algorithms.copy")}
        disabled={!code.data}
        busy={isPending}
        onPress={() =>
          make(
            code.data!.code,
            t("algorithms.copyOf", { from }),
            name,
            ({ id }) => router.push(`/algorithms/${id}`)
          )
        }
      />
      <Failed error={error} />
    </>
  );
}

/** What changed in the code of someone else, which only the copy keeps. */
export function SaveCopy({
  algorithm,
  version,
  before,
  after,
  thenSimulate,
  onSaved,
}: {
  algorithm: Algorithm;
  version: number;
  before: string;
  after: string;
  thenSimulate: boolean;
  onSaved: (copy: Algorithm) => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(useCopyName(algorithm));
  const [note, setNote] = useState("");
  const { from, error, isPending, make } = useMakeCopy(algorithm, version);
  const submit = () => {
    if (!name.trim() || isPending) return;
    const made = t("algorithms.changedFrom", { from });
    make(after, note.trim() ? `${made}: ${note.trim()}` : made, name, onSaved);
  };
  return (
    <>
      <Text>{t("algorithms.copyExplained", { name: algorithm.name })}</Text>
      <Field
        label={t("algorithms.nameOfCopy")}
        maxLength={LONGEST.name}
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
      />
      <Field
        label={t("algorithms.note")}
        hint={t("algorithms.noteHint")}
        maxLength={120}
        value={note}
        onChangeText={setNote}
        onSubmitEditing={submit}
      />
      <Changes before={before} after={after} />
      <Failed error={error} />
      {isAboutLimits(error) && <AskForMore what="limits" />}
      <Row style={{ justifyContent: "flex-end" }}>
        <Button
          kind="main"
          icon={thenSimulate ? "play" : "copy"}
          label={
            thenSimulate
              ? t("algorithms.copyAndSimulate")
              : t("algorithms.saveCopy")
          }
          disabled={!name.trim()}
          busy={isPending}
          onPress={submit}
        />
      </Row>
    </>
  );
}
