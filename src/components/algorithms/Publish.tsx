import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { PaperDetails } from "@/components/Paper";
import { Button, Fetched, Field, Notice, Row, Text } from "@/components/ui";
import type { Algorithm, Paper, Publication } from "@/lib/api";
import {
  useAskToPublish,
  useCurrentUser,
  useGiveUpPublishing,
  usePublication,
  useReadPaper,
} from "@/lib/data";
import { fullDate } from "@/lib/format";
import { useIsWide } from "@/lib/theme";

const EMPTY: Paper = { url: "", title: "", authors: "", abstract: "" };

/** Everyone only sees an algorithm after an admin says yes. */
export function Publish({
  algorithm,
  onDone,
}: {
  algorithm: Algorithm;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const publication = usePublication(algorithm.id);
  return (
    <Fetched query={publication} loading={t("share.share")}>
      {(last) => (
        <Asked
          key={last?.id ?? ""}
          algorithm={algorithm}
          last={last}
          onDone={onDone}
        />
      )}
    </Fetched>
  );
}

function Asked({
  algorithm,
  last,
  onDone,
}: {
  algorithm: Algorithm;
  last: Publication | null;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [changing, setChanging] = useState(false);
  const giveUp = useGiveUpPublishing(algorithm.id);
  if (last?.status === "pending" && !changing) {
    return (
      <View style={{ gap: 12 }}>
        <Notice tone="muted">
          {t("publish.waiting", { date: fullDate(last.askedAt) })}
        </Notice>
        {last.paper && <PaperDetails paper={last.paper} />}
        {giveUp.error && <Notice>{giveUp.error.message}</Notice>}
        <Row wrap style={{ justifyContent: "flex-end" }}>
          <Button
            icon="x"
            label={t("publish.giveUp")}
            busy={giveUp.isPending}
            onPress={() => giveUp.mutate()}
          />
          <Button
            icon="edit-2"
            label={t("publish.change")}
            onPress={() => setChanging(true)}
          />
        </Row>
      </View>
    );
  }
  return (
    <Form
      algorithm={algorithm}
      start={last?.paper ?? algorithm.paper ?? EMPTY}
      refused={last?.status === "refused" ? last : null}
      onDone={onDone}
    />
  );
}

function Form({
  algorithm,
  start,
  refused,
  onDone,
}: {
  algorithm: Algorithm;
  start: Paper;
  refused: Publication | null;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const isAdmin = useCurrentUser().data?.isAdmin;
  const [paper, setPaper] = useState(start);
  const read = useReadPaper();
  const ask = useAskToPublish(algorithm.id);
  const isPublic = algorithm.visibility === "public";
  const change = (changes: Partial<Paper>) =>
    setPaper((current) => ({ ...current, ...changes }));
  const fillIn = () =>
    paper.url.trim() && read.mutate(paper.url, { onSuccess: change });
  const problem = ask.error ?? read.error;
  return (
    <View style={{ gap: 12 }}>
      {refused && (
        <Notice tone="late">
          {refused.reason
            ? t("publish.refusedBecause", { reason: refused.reason })
            : t("publish.refused")}
        </Notice>
      )}
      {!isAdmin && (
        <Text tone="muted">
          {t(isPublic ? "publish.changeText" : "publish.text")}
        </Text>
      )}
      <Text kind="heading">{t("publish.paper")}</Text>
      <Text tone="muted">{t("publish.paperText")}</Text>
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "flex-end" : undefined,
          gap: 8,
        }}
      >
        <View style={{ flex: wide ? 1 : undefined }}>
          <Field
            label={t("publish.link")}
            placeholder="https://doi.org/10.1000/182"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={500}
            value={paper.url}
            onChangeText={(url) => change({ url })}
            onSubmitEditing={fillIn}
          />
        </View>
        <Button
          icon="download"
          label={t("publish.fillIn")}
          disabled={!paper.url.trim()}
          busy={read.isPending}
          onPress={fillIn}
        />
      </View>
      <Field
        label={t("publish.title")}
        maxLength={300}
        value={paper.title}
        onChangeText={(title) => change({ title })}
      />
      <Field
        label={t("publish.authors")}
        maxLength={1000}
        value={paper.authors}
        onChangeText={(authors) => change({ authors })}
      />
      <Field
        label={t("publish.abstract")}
        multiline
        numberOfLines={5}
        maxLength={5000}
        style={{ minHeight: 120, textAlignVertical: "top" }}
        value={paper.abstract}
        onChangeText={(abstract) => change({ abstract })}
      />
      {problem && <Notice>{problem.message}</Notice>}
      <Row style={{ justifyContent: "flex-end" }}>
        <Button
          kind="main"
          icon={isAdmin ? "globe" : "send"}
          label={t(
            isAdmin
              ? isPublic
                ? "share.save"
                : "publish.publish"
              : isPublic
                ? "publish.askChange"
                : "publish.ask"
          )}
          busy={ask.isPending}
          // For who waits, what comes next is shown here
          onPress={() =>
            ask.mutate(paper, {
              onSuccess: ({ status }) => status === "approved" && onDone(),
            })
          }
        />
      </Row>
    </View>
  );
}
