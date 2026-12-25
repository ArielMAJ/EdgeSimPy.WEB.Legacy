import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShareButton } from "@/components/Share";
import { Button, ConfirmSheet, Field, Row, Sheet } from "@/components/ui";
import type { Algorithm } from "@/lib/api";
import { useDeleteAlgorithm, useUpdateAlgorithm } from "@/lib/data";
import { useIsWide } from "@/lib/theme";
import { Failed } from "@/components/Toasts";

/** What its owner can do with an algorithm, besides changing its code. */
export function Actions({ algorithm }: { algorithm: Algorithm }) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const remove = useDeleteAlgorithm();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const { id, name, mine, isExample } = algorithm;
  return (
    <>
      <ShareButton
        kind="algorithm"
        item={algorithm}
        name={name}
        iconOnly={!wide}
      />
      {mine && (
        <>
          <Button
            iconOnly
            icon="edit-2"
            label={t("algorithms.edit")}
            onPress={() => setEditing(true)}
          />
          {/* It would come back alone, so it is hidden instead */}
          {!isExample && (
            <Button
              iconOnly
              icon="trash-2"
              label={t("algorithms.delete")}
              onPress={() => setRemoving(true)}
            />
          )}
        </>
      )}
      <Sheet
        open={editing}
        title={t("algorithms.edit")}
        onClose={() => setEditing(false)}
      >
        {editing && (
          <Edit algorithm={algorithm} onDone={() => setEditing(false)} />
        )}
      </Sheet>
      <Failed error={remove.error} />
      <ConfirmSheet
        title={t("algorithms.deleteThis", { name })}
        message={t("algorithms.deleteText")}
        action={t("algorithms.delete")}
        open={removing}
        busy={remove.isPending}
        onClose={() => setRemoving(false)}
        onConfirm={() =>
          remove.mutate(id, { onSuccess: () => router.replace("/algorithms") })
        }
      />
    </>
  );
}

function Edit({
  algorithm,
  onDone,
}: {
  algorithm: Algorithm;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const update = useUpdateAlgorithm();
  const [name, setName] = useState(algorithm.name);
  const [description, setDescription] = useState(algorithm.description);
  return (
    <>
      <Field
        label={t("algorithms.name")}
        maxLength={120}
        value={name}
        onChangeText={setName}
      />
      <Field
        label={t("algorithms.description")}
        maxLength={2000}
        value={description}
        onChangeText={setDescription}
      />
      <Failed error={update.error} />
      <Row style={{ justifyContent: "flex-end" }}>
        <Button
          kind="main"
          label={t("share.save")}
          disabled={!name.trim()}
          busy={update.isPending}
          onPress={() =>
            update.mutate(
              { id: algorithm.id, input: { name, description } },
              { onSuccess: onDone }
            )
          }
        />
      </Row>
    </>
  );
}
