import { router } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { DraftNotice } from "@/components/DraftNotice";
import { EditorFrame } from "@/components/code/EditorFrame";
import type { EditorHandle } from "@/components/code/types";
import { Reveal } from "@/components/motion";
import {
  Button,
  Choice,
  Fetched,
  Field,
  Notice,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import { BLANK } from "@/lib/algorithms/blank";
import type { Algorithm } from "@/lib/api";
import { useAlgorithms, useCreateAlgorithm, useReadCode } from "@/lib/data";
import { useDraft, useKeepDraft } from "@/lib/drafts";
import { pickTextFile } from "@/lib/files";
import { useIsWide } from "@/lib/theme";

interface Draft {
  name: string;
  description: string;
  from: string;
  code: string;
}

/** The editor is already here, so that people see what they start from. */
export default function NewAlgorithm() {
  const { t } = useTranslation();
  const examples = useAlgorithms();
  const draft = useDraft<Draft>("algorithm.new", "");
  return (
    <Screen full title={t("algorithms.new")} tip="algorithm">
      <Fetched query={examples} loading={t("algorithms.loading")}>
        {(items) =>
          draft !== undefined && <Editor examples={items} draft={draft} />
        }
      </Fetched>
    </Screen>
  );
}

function Editor({
  examples,
  draft,
}: {
  examples: Algorithm[];
  draft: Draft | null;
}) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const editor = useRef<EditorHandle>(null);
  const [blank] = useState<Draft>(() => ({
    name: t("algorithms.myAlgorithm"),
    description: "",
    from: "blank",
    code: BLANK,
  }));
  const [initial] = useState(draft ?? blank);
  const [now, setNow] = useState(initial);
  const [restored, setRestored] = useState(!!draft);
  /** The code as it came. With a draft it isn't known, so it counts as changed */
  const [came, setCame] = useState(draft ? null : BLANK);
  /** What was there before choosing another start, if it was changed by hand */
  const [replaced, setReplaced] = useState<Draft | null>(null);
  const [error, setError] = useState<string>();
  const readCode = useReadCode();
  const create = useCreateAlgorithm();
  const { name, description, from, code } = now;
  const change = (changes: Partial<Draft>) =>
    setNow((current) => ({ ...current, ...changes }));

  const isChanged =
    code !== came || name !== blank.name || !!description.trim();
  const { forget } = useKeepDraft(
    "algorithm.new",
    "",
    isChanged && !create.isSuccess ? now : null
  );

  const show = (next: Partial<Draft> & { code: string }) => {
    change(next);
    editor.current?.setCode(next.code);
  };
  const start = (next: Partial<Draft> & { code: string }) => {
    setReplaced(code !== came && code !== next.code ? now : null);
    setCame(next.code);
    show(next);
  };
  const choose = async (value: string) => {
    setError(undefined);
    try {
      if (value === "blank") return start({ from: value, code: BLANK });
      if (value === "file") {
        const file = await pickTextFile(["text/x-python", "text/plain", ".py"]);
        if (!file) return;
        const isNamed = name.trim() && name !== blank.name;
        return start({
          from: value,
          code: file.text,
          ...(!isNamed && { name: file.name.replace(/\.\w+$/, "") }),
        });
      }
      const { id, latestVersion } = examples.find((it) => it.id === value)!;
      start({ from: value, code: await readCode(id, latestVersion) });
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  const save = (then?: "simulate") => {
    if (create.isPending || create.isSuccess) return;
    if (!name.trim()) return setError(t("algorithms.nameFirst"));
    setError(undefined);
    const basedOn = examples.find(({ id }) => id === from)?.name;
    create.mutate(
      { input: { name, description, code, ...(basedOn && { basedOn }) } },
      {
        onSuccess: ({ id, latestVersion }) => {
          forget();
          router.replace(`/algorithms/${id}`);
          if (then !== "simulate") return;
          router.push({
            pathname: "/runs/new",
            params: { algorithm: id, version: String(latestVersion) },
          });
        },
      }
    );
  };
  const problem = error ?? create.error?.message;

  return (
    <>
      <DraftNotice
        open={restored}
        onDiscard={() => {
          setRestored(false);
          setReplaced(null);
          setCame(BLANK);
          show(blank);
        }}
      />
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "flex-end" : undefined,
          gap: 14,
        }}
      >
        <View style={{ flex: wide ? 2 : undefined }}>
          <Field
            label={t("algorithms.name")}
            maxLength={120}
            value={name}
            onChangeText={(text) => change({ name: text })}
          />
        </View>
        <View style={{ flex: wide ? 3 : undefined }}>
          <Choice
            label={t("algorithms.startFrom")}
            options={[
              { value: "blank", label: t("algorithms.blank") },
              ...examples.map(({ id, name: label }) => ({ value: id, label })),
              { value: "file", label: t("algorithms.file") },
            ]}
            value={from}
            onChange={choose}
          />
        </View>
      </View>
      <Reveal open={!!replaced} gap={14}>
        <Row wrap>
          <Text tone="muted" style={{ flexShrink: 1 }}>
            {t("algorithms.replaced")}
          </Text>
          <Button
            icon="rotate-ccw"
            label={t("algorithms.bringBack")}
            onPress={() => {
              setCame(null);
              setReplaced(null);
              show(replaced!);
            }}
          />
        </Row>
      </Reveal>
      {problem && <Notice>{problem}</Notice>}
      {isAboutLimits(create.error) && <AskForMore what="limits" />}
      <EditorFrame
        ref={editor}
        initial={initial.code}
        code={code}
        onChange={(text) => change({ code: text })}
        canSave={!create.isPending}
        onSave={() => save()}
        onRun={() => save("simulate")}
        status={
          <Text kind="small" tone="muted">
            {t(isChanged ? "algorithms.draftKept" : "algorithms.changeHere")}
          </Text>
        }
      />
      <Field
        label={t("algorithms.description")}
        placeholder={t("algorithms.descriptionHint")}
        maxLength={2000}
        value={description}
        onChangeText={(text) => change({ description: text })}
      />
    </>
  );
}
