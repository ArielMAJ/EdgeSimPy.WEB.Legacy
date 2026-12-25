import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { DraftNotice } from "@/components/DraftNotice";
import { CodeDiff } from "@/components/code/CodeDiff";
import { EditorFrame } from "@/components/code/EditorFrame";
import type { EditorHandle } from "@/components/code/types";
import { Button, Field, Row, Sheet, Text } from "@/components/ui";
import { countChanges } from "@/lib/algorithms/compare";
import type { Algorithm } from "@/lib/api";
import { useSaveVersion } from "@/lib/data";
import { useKeepDraft } from "@/lib/drafts";
import { RADIUS, useTheme } from "@/lib/theme";
import { Failed } from "@/components/Toasts";

/** The editor and what is around it, like in an IDE. */
export function Workbench({
  algorithm,
  version,
  code: opened,
  draft,
  readOnly,
  line,
}: {
  algorithm: Algorithm;
  /** The one that is open */
  version: number;
  code: string;
  /** What was changed before, and not saved */
  draft?: string;
  readOnly: boolean;
  line?: number;
}) {
  const { t } = useTranslation();
  const editor = useRef<EditorHandle>(null);
  const [saved, setSaved] = useState({ version, code: opened });
  const [code, setCode] = useState(draft ?? opened);
  const [restored, setRestored] = useState(
    draft !== undefined && draft !== opened
  );
  const [saving, setSaving] = useState<"save" | "simulate" | null>(null);
  const changed = code !== saved.code;
  const { id } = algorithm;

  useKeepDraft(
    `algorithm.${id}`,
    String(saved.version),
    changed && !readOnly ? code : null
  );

  useEffect(() => {
    if (!line) return;
    // After the editor has its size
    const timer = setTimeout(() => editor.current?.goTo(line), 150);
    return () => clearTimeout(timer);
  }, [line]);

  const simulate = () =>
    router.push({
      pathname: "/runs/new",
      params: {
        algorithm: id,
        version: String(readOnly ? version : saved.version),
      },
    });
  const save = () => changed && !readOnly && setSaving("save");
  const run = () => (changed && !readOnly ? setSaving("simulate") : simulate());
  const discard = () => {
    editor.current?.setCode(saved.code);
    setRestored(false);
  };

  return (
    <>
      <DraftNotice open={restored && changed} onDiscard={discard} />
      <EditorFrame
        ref={editor}
        initial={draft ?? opened}
        code={code}
        onChange={setCode}
        readOnly={readOnly}
        canSave={changed}
        onSave={save}
        onRun={run}
        status={
          <Text kind="small" tone={changed ? "late" : "muted"}>
            {`v${saved.version}  `}
            {readOnly
              ? ""
              : changed
                ? t("algorithms.notSaved")
                : t("algorithms.saved")}
          </Text>
        }
      />
      <Sheet
        open={saving !== null}
        title={t("algorithms.saveTitle", { number: saved.version + 1 })}
        onClose={() => setSaving(null)}
      >
        {saving && (
          <SaveVersion
            id={id}
            before={saved.code}
            after={code}
            version={saved.version}
            thenSimulate={saving === "simulate"}
            onSaved={(next) => {
              setSaved({ version: next, code });
              setRestored(false);
              setSaving(null);
              if (saving === "simulate") {
                router.push({
                  pathname: "/runs/new",
                  params: { algorithm: id, version: String(next) },
                });
              }
            }}
          />
        )}
      </Sheet>
    </>
  );
}

/** What changed and a few words about it, like a commit. */
function SaveVersion({
  id,
  before,
  after,
  version,
  thenSimulate,
  onSaved,
}: {
  id: string;
  before: string;
  after: string;
  version: number;
  thenSimulate: boolean;
  onSaved: (version: number) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [note, setNote] = useState("");
  const save = useSaveVersion();
  const submit = () =>
    save.mutate(
      { id, input: { code: after, note, basedOnVersion: version } },
      { onSuccess: ({ latestVersion }) => onSaved(latestVersion) }
    );
  return (
    <>
      <Field
        label={t("algorithms.note")}
        hint={t("algorithms.noteHint")}
        maxLength={200}
        autoFocus
        value={note}
        onChangeText={setNote}
        onSubmitEditing={submit}
      />
      <Text tone="muted">
        {t("algorithms.changes", countChanges(before, after))}
      </Text>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.edge,
          borderRadius: RADIUS.control,
          overflow: "hidden",
        }}
      >
        <CodeDiff before={before} after={after} layout="inline" />
      </View>
      <Failed error={save.error} />
      <Row style={{ justifyContent: "flex-end" }}>
        <Button
          kind="main"
          icon={thenSimulate ? "play" : "save"}
          label={
            thenSimulate
              ? t("algorithms.saveAndSimulate")
              : t("algorithms.save")
          }
          busy={save.isPending}
          onPress={submit}
        />
      </Row>
    </>
  );
}
