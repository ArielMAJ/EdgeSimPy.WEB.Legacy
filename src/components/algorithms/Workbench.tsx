import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DraftNotice } from "@/components/DraftNotice";
import { EditorFrame } from "@/components/code/EditorFrame";
import type { EditorHandle } from "@/components/code/types";
import { Button, Field, Row, Sheet, Text } from "@/components/ui";
import type { Algorithm } from "@/lib/api";
import { useSaveVersion } from "@/lib/data";
import { useKeepDraft } from "@/lib/drafts";
import { Failed } from "@/components/Toasts";
import { Changes } from "./Changes";
import { isOwn, SaveCopy } from "./Copy";

/**
 * The editor and what is around it, like in an IDE. The code of someone else can be changed
 * too, and then it is saved as a copy.
 */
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
  const own = isOwn(algorithm);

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

  const simulate = (algorithm = id, number = saved.version) =>
    router.push({
      pathname: "/runs/new",
      params: { algorithm, version: String(number) },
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
        saveLabel={own ? undefined : t("algorithms.saveCopy")}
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
        title={
          own
            ? t("algorithms.saveTitle", { number: saved.version + 1 })
            : t("algorithms.saveCopy")
        }
        onClose={() => setSaving(null)}
      >
        {saving && !own && (
          <SaveCopy
            algorithm={algorithm}
            version={saved.version}
            before={saved.code}
            after={code}
            thenSimulate={saving === "simulate"}
            onSaved={(copy) => {
              setSaving(null);
              // What was changed is in the copy now
              discard();
              router.push(`/algorithms/${copy.id}`);
              if (saving === "simulate") simulate(copy.id, copy.latestVersion);
            }}
          />
        )}
        {saving && own && (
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
              if (saving === "simulate") simulate(id, next);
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
      <Changes before={before} after={after} />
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
