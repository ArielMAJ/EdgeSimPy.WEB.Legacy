import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type {
  Algorithm,
  Publication,
  Shareable,
  Shared,
  Sharing,
} from "@/lib/api";
import { useCurrentUser, useShare, useSharing } from "@/lib/data";
import { Publish, Published } from "./algorithms/Publish";
import { CopyLink } from "./CopyLink";
import { Button, Choice, Fetched, Field, Notice, Row, Sheet, Text } from "./ui";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** For its owner, and for admins when it is public. The others can still pass the link. */
export function ShareButton({
  kind,
  item,
  name,
  iconOnly,
}: {
  kind: Shareable;
  item: Shared & { id: string };
  name: string;
  iconOnly?: boolean;
}) {
  const { t } = useTranslation();
  const isAdmin = useCurrentUser().data?.isAdmin;
  const [open, setOpen] = useState(false);
  if (!item.mine && !(isAdmin && item.visibility === "public")) {
    return <CopyLink iconOnly={iconOnly} kind={kind} id={item.id} />;
  }
  const close = () => setOpen(false);
  return (
    <>
      <Button
        iconOnly={iconOnly}
        icon="share-2"
        label={t("share.share")}
        onPress={() => setOpen(true)}
      />
      <Sheet open={open} title={t("share.title", { name })} onClose={close}>
        {open &&
          (item.mine ? (
            <Mine
              kind={kind}
              id={item.id}
              algorithm={kind === "algorithm" ? (item as Algorithm) : undefined}
              onDone={close}
            />
          ) : (
            <Moderate kind={kind} id={item.id} onDone={close} />
          ))}
      </Sheet>
    </>
  );
}

interface FormProps {
  kind: Shareable;
  id: string;
  /** When it is one. An admin has to approve it to be public */
  algorithm?: Algorithm;
  onDone: () => void;
}

function Mine(props: FormProps) {
  const { t } = useTranslation();
  const sharing = useSharing(props.kind, props.id, true);
  return (
    <Fetched query={sharing} loading={t("share.share")}>
      {(saved) => <Form {...props} saved={saved} />}
    </Fetched>
  );
}

function Form({
  kind,
  id,
  algorithm,
  saved,
  onDone,
}: FormProps & { saved: Sharing }) {
  const { t } = useTranslation();
  const share = useShare(kind, id);
  const [visibility, setVisibility] = useState(saved.visibility);
  const [emails, setEmails] = useState(saved.emails);
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<Publication | null>(null);
  const typed = draft.trim().toLowerCase();
  const isEmail = EMAIL.test(typed);
  const withTyped =
    isEmail && !emails.includes(typed) ? [...emails, typed] : emails;
  const needsApproval = !!algorithm && visibility === "public";
  const add = () => {
    if (!isEmail) return;
    setEmails(withTyped);
    setDraft("");
  };
  if (algorithm && asked) {
    return (
      <Published algorithm={algorithm} publication={asked} onDone={onDone} />
    );
  }
  return (
    <>
      <Choice
        label={t("share.who")}
        options={[
          { value: "private", label: t("share.private") },
          { value: "public", label: t("share.public") },
        ]}
        value={visibility}
        onChange={setVisibility}
      />
      <Text tone="muted">
        {t(
          algorithm?.isExample && visibility === "private"
            ? "share.standardPrivateText"
            : `share.${visibility}Text`
        )}
      </Text>
      {visibility === "private" && (
        <View style={{ gap: 8 }}>
          <Row style={{ alignItems: "flex-end" }}>
            <View style={{ flex: 1 }}>
              <Field
                label={t("share.email")}
                autoCapitalize="none"
                autoComplete="off"
                keyboardType="email-address"
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={add}
              />
            </View>
            <Button
              icon="plus"
              label={t("share.add")}
              disabled={!isEmail}
              onPress={add}
            />
          </Row>
          {emails.map((email) => (
            <Row key={email}>
              <Text style={{ flex: 1 }} numberOfLines={1}>
                {email}
              </Text>
              <Button
                iconOnly
                icon="x"
                label={t("share.remove", { email })}
                onPress={() => setEmails(emails.filter((it) => it !== email))}
              />
            </Row>
          ))}
        </View>
      )}
      {kind === "run" && <Text tone="muted">{t("share.runText")}</Text>}
      {share.error && <Notice>{share.error.message}</Notice>}
      {needsApproval ? (
        <Publish algorithm={algorithm} onAsked={setAsked} />
      ) : (
        <Row wrap style={{ justifyContent: "space-between" }}>
          <CopyLink kind={kind} id={id} />
          <Button
            kind="main"
            label={t("share.save")}
            busy={share.isPending}
            onPress={() =>
              // What was typed and not added is still what they want
              share.mutate(
                { visibility, emails: withTyped },
                { onSuccess: onDone }
              )
            }
          />
        </Row>
      )}
    </>
  );
}

function Moderate({ kind, id, onDone }: FormProps) {
  const { t } = useTranslation();
  const share = useShare(kind, id);
  return (
    <>
      <Text>{t("share.moderate")}</Text>
      {share.error && <Notice>{share.error.message}</Notice>}
      <Row style={{ justifyContent: "flex-end" }}>
        <Button
          icon="lock"
          label={t("share.makePrivate")}
          busy={share.isPending}
          onPress={() =>
            share.mutate(
              { visibility: "private", emails: [] },
              { onSuccess: onDone }
            )
          }
        />
      </Row>
    </>
  );
}
