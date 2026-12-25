import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { PublicationRequest } from "@/lib/api";
import { useDecidePublication, usePublicationRequests } from "@/lib/data";
import { fullDate } from "@/lib/format";
import { useTheme } from "@/lib/theme";
import { PaperDetails } from "./Paper";
import { Button, Fetched, Field, Notice, Panel, Row, Sheet, Text } from "./ui";

/** What people want to show to everyone, for admins to read and answer. */
export function RequestsPanel() {
  const { t } = useTranslation();
  const theme = useTheme();
  const requests = usePublicationRequests(true);
  return (
    <Fetched query={requests} loading={t("requests.title")}>
      {(waiting) => (
        <Panel style={{ gap: 14 }}>
          <View style={{ gap: 2 }}>
            <Text kind="heading">{t("requests.title")}</Text>
            <Text tone="muted">
              {t(waiting.length ? "requests.text" : "requests.none")}
            </Text>
          </View>
          {waiting.map((request) => (
            <View
              key={request.id}
              style={{
                gap: 10,
                paddingTop: 14,
                borderTopWidth: 1,
                borderColor: theme.edge,
              }}
            >
              <Request request={request} />
            </View>
          ))}
        </Panel>
      )}
    </Fetched>
  );
}

function Request({ request }: { request: PublicationRequest }) {
  const { t } = useTranslation();
  const decide = useDecidePublication();
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState("");
  const { id, algorithmId, algorithmName, algorithmDescription } = request;
  return (
    <>
      <View style={{ gap: 2 }}>
        <Text kind="strong">{algorithmName}</Text>
        <Text kind="small" tone="muted">
          {t("requests.by", {
            name: request.ownerEmail ?? request.ownerName,
            date: fullDate(request.askedAt),
          })}
        </Text>
      </View>
      {!!algorithmDescription && <Text>{algorithmDescription}</Text>}
      {request.paper ? (
        <PaperDetails paper={request.paper} />
      ) : (
        <Text tone="muted">{t("requests.noPaper")}</Text>
      )}
      {decide.error && !refusing && <Notice>{decide.error.message}</Notice>}
      <Row wrap>
        <Button
          icon="code"
          label={t("requests.read")}
          onPress={() => router.push(`/algorithms/${algorithmId}`)}
        />
        <Button
          icon="x"
          label={t("requests.refuse")}
          onPress={() => setRefusing(true)}
        />
        <Button
          kind="main"
          icon="check"
          label={t("requests.approve")}
          busy={decide.isPending && !refusing}
          onPress={() =>
            decide.mutate({ requestId: id, approved: true, reason: "" })
          }
        />
      </Row>
      <Sheet
        open={refusing}
        title={t("requests.refuseThis", { name: algorithmName })}
        onClose={() => setRefusing(false)}
      >
        <Field
          label={t("requests.reason")}
          hint={t("requests.reasonHint")}
          maxLength={500}
          value={reason}
          onChangeText={setReason}
        />
        {decide.error && <Notice>{decide.error.message}</Notice>}
        <Row style={{ justifyContent: "flex-end" }}>
          <Button
            kind="main"
            label={t("requests.refuse")}
            busy={decide.isPending}
            onPress={() =>
              decide.mutate(
                { requestId: id, approved: false, reason },
                { onSuccess: () => setRefusing(false) }
              )
            }
          />
        </Row>
      </Sheet>
    </>
  );
}
