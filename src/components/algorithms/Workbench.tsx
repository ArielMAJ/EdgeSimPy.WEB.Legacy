import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View, useWindowDimensions } from "react-native";
import { CodeDiff } from "@/components/code/CodeDiff";
import { CodeEditor } from "@/components/code/CodeEditor";
import { ProblemList } from "@/components/code/ProblemList";
import type { EditorHandle } from "@/components/code/types";
import { useProblems } from "@/components/code/useProblems";
import { Button, Field, Icon, Notice, Row, Sheet, Text } from "@/components/ui";
import { countChanges } from "@/lib/algorithms/compare";
import { keepDraft } from "@/lib/algorithms/drafts";
import { format } from "@/lib/algorithms/ruff";
import type { Algorithm } from "@/lib/api";
import { useSaveVersion } from "@/lib/data";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";

const DRAFT_MS = 500;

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
  const theme = useTheme();
  const wide = useIsWide();
  const screen = useWindowDimensions();
  const editor = useRef<EditorHandle>(null);
  const [saved, setSaved] = useState({ version, code: opened });
  const [code, setCode] = useState(draft ?? opened);
  const [restored, setRestored] = useState(
    draft !== undefined && draft !== opened
  );
  const [position, setPosition] = useState({ line: 1, column: 1 });
  const [saving, setSaving] = useState<"save" | "simulate" | null>(null);
  const [failed, setFailed] = useState(false);
  const [showsProblems, setShowsProblems] = useState(wide);
  const problems = useProblems(code, !readOnly);
  const errors = problems.filter(({ severity }) => severity === "error").length;
  const problemsLabel = problems.length
    ? t("algorithms.problem", { count: problems.length })
    : t("algorithms.noProblems");
  const changed = code !== saved.code;
  const { id } = algorithm;

  useEffect(() => {
    if (readOnly) return;
    const timer = setTimeout(
      () => keepDraft(id, changed ? { version: saved.version, code } : null),
      DRAFT_MS
    );
    return () => clearTimeout(timer);
  }, [readOnly, id, changed, saved.version, code]);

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
  const tidy = async () => {
    if (readOnly) return;
    try {
      const next = await format(code);
      setFailed(false);
      editor.current?.setCode(next);
    } catch {
      setFailed(true);
    }
  };
  const shortcuts = useRef({ save, run });
  useEffect(() => {
    shortcuts.current = { save, run };
  });
  // Also when the editor doesn't have the focus, such as after pressing a button
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const listen = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.ctrlKey || event.metaKey)) return;
      const action = { s: "save", Enter: "run" }[event.key] as
        "save" | "run" | undefined;
      if (!action) return;
      event.preventDefault();
      shortcuts.current[action]();
    };
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, []);
  const discard = () => {
    editor.current?.setCode(saved.code);
    setRestored(false);
  };

  return (
    <>
      {restored && changed && (
        <Row wrap>
          <Text tone="muted" style={{ flexShrink: 1 }}>
            {t("algorithms.draft")}
          </Text>
          <Button label={t("algorithms.discard")} onPress={discard} />
        </Row>
      )}
      <View
        style={{
          height: Math.max(
            380,
            screen.height - (wide ? 250 : 330) - (readOnly ? 40 : 0)
          ),
          overflow: "hidden",
          borderRadius: RADIUS.panel,
          borderWidth: 1,
          borderColor: theme.edge,
          backgroundColor: theme.surface,
        }}
      >
        <Row
          style={{
            padding: 8,
            paddingLeft: 14,
            borderBottomWidth: 1,
            borderColor: theme.edge,
          }}
        >
          <Icon name="file-text" size={14} color={theme.muted} />
          <Text kind="strong" numberOfLines={1} style={{ flex: 1 }}>
            {wide ? "algorithm.py  " : ""}
            <Text kind="small" tone={changed ? "late" : "muted"}>
              {`v${saved.version}  `}
              {readOnly
                ? ""
                : changed
                  ? t("algorithms.notSaved")
                  : t("algorithms.saved")}
            </Text>
          </Text>
          {!readOnly && (
            <>
              <Button
                iconOnly={!wide}
                icon="align-left"
                label={t("algorithms.format")}
                onPress={tidy}
              />
              <Button
                iconOnly={!wide}
                icon="save"
                label={t("algorithms.save")}
                disabled={!changed}
                onPress={save}
              />
            </>
          )}
          <Button
            kind="main"
            icon="play"
            label={t("algorithms.simulate")}
            disabled={errors > 0}
            onPress={run}
          />
        </Row>
        <View style={{ flex: 1, minHeight: 0 }}>
          <CodeEditor
            ref={editor}
            initial={code}
            label={t("algorithms.code")}
            readOnly={readOnly}
            problems={readOnly ? undefined : problems}
            onChange={setCode}
            onMove={setPosition}
            onSave={save}
            onRun={run}
            onFormat={tidy}
          />
        </View>
        {!readOnly && showsProblems && problems.length > 0 && (
          <ProblemList
            problems={problems}
            onOpen={(problem) =>
              editor.current?.goTo(problem.line, problem.column)
            }
          />
        )}
        <Row
          gap={16}
          style={{
            paddingHorizontal: 14,
            minHeight: 30,
            borderTopWidth: 1,
            borderColor: theme.edge,
            backgroundColor: theme.sunken,
          }}
        >
          {!readOnly && (
            <Pressable
              accessibilityRole="button"
              aria-label={problemsLabel}
              aria-expanded={showsProblems}
              onPress={() => setShowsProblems(!showsProblems)}
              style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <Icon
                name={
                  errors
                    ? "x-circle"
                    : problems.length
                      ? "alert-triangle"
                      : "check-circle"
                }
                size={13}
                color={errors ? theme.danger : theme.muted}
              />
              <Text kind="small" tone={errors ? "danger" : "muted"}>
                {problemsLabel}
              </Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          <Text kind="small" tone="muted" numberOfLines={1}>
            {t("algorithms.position", { ...position })}
          </Text>
          {wide && (
            <Text kind="small" tone="muted">
              Python 3.12
            </Text>
          )}
        </Row>
      </View>
      {failed && <Notice tone="late">{t("algorithms.cantFormat")}</Notice>}
      {wide && !readOnly && (
        <Text kind="small" tone="muted">
          {t("algorithms.shortcuts")}
        </Text>
      )}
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
      {save.error && <Notice>{save.error.message}</Notice>}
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
