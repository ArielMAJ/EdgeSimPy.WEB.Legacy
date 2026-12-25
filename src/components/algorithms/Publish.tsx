import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CopyLink } from "@/components/CopyLink";
import { PaperDetails } from "@/components/Paper";
import {
  Button,
  Fetched,
  Field,
  Icon,
  Notice,
  Row,
  Text,
} from "@/components/ui";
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
import { Failed } from "@/components/Toasts";

const EMPTY: Paper = { url: "", title: "", authors: "", abstract: "" };

/** Everyone only sees an algorithm after an admin says yes. */
export function Publish({
  algorithm,
  onAsked,
}: {
  algorithm: Algorithm;
  onAsked: (publication: Publication) => void;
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
          onAsked={onAsked}
        />
      )}
    </Fetched>
  );
}

function Asked({
  algorithm,
  last,
  onAsked,
}: {
  algorithm: Algorithm;
  last: Publication | null;
  onAsked: (publication: Publication) => void;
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
        <Failed error={giveUp.error} />
        <Row wrap style={{ justifyContent: "flex-end" }}>
          <CopyLink kind="algorithm" id={algorithm.id} />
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
      onAsked={onAsked}
    />
  );
}

function Form({
  algorithm,
  start,
  refused,
  onAsked,
}: {
  algorithm: Algorithm;
  start: Paper;
  refused: Publication | null;
  onAsked: (publication: Publication) => void;
}) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const isAdmin = useCurrentUser().data?.isAdmin;
  const [paper, setPaper] = useState(start);
  const read = useReadPaper();
  // Not with `mutate`, which says nothing after the form is replaced by the answer
  const ask = useAskToPublish(algorithm.id, onAsked);
  const isPublic = algorithm.visibility === "public";
  const change = (changes: Partial<Paper>) =>
    setPaper((current) => ({ ...current, ...changes }));
  const fillIn = () =>
    paper.url.trim() && read.mutate(paper.url, { onSuccess: change });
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
      {read.error && <Notice>{read.error.message}</Notice>}
      <Failed error={ask.error} />
      <Row wrap style={{ justifyContent: "space-between" }}>
        <CopyLink kind="algorithm" id={algorithm.id} />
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
          onPress={() => ask.mutate(paper)}
        />
      </Row>
    </View>
  );
}

/** The end, for every answer: what happened, the link, and a way out. */
export function Published({
  algorithm,
  publication,
  onDone,
}: {
  algorithm: Algorithm;
  publication: Publication;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const isApproved = publication.status === "approved";
  return (
    <View style={{ gap: 14 }}>
      <Row gap={10} style={{ alignItems: "flex-start" }}>
        <Icon name={isApproved ? "check-circle" : "clock"} size={20} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text kind="heading">
            {t(isApproved ? "publish.doneTitle" : "publish.askedTitle")}
          </Text>
          <Text tone="muted">
            {t(isApproved ? "publish.doneText" : "publish.askedText")}
          </Text>
        </View>
      </Row>
      <Row wrap style={{ justifyContent: "space-between" }}>
        <CopyLink kind="algorithm" id={algorithm.id} />
        <Button kind="main" label={t("common.ok")} onPress={onDone} />
      </Row>
    </View>
  );
}
