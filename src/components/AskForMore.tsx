import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Linking } from "react-native";
import { ApiError, SystemOwner, graphql, queries } from "@/lib/api";
import { APP_NAME } from "@/lib/about";
import { Button, Panel, Row, Text } from "./ui";

/** Whether an error is about a limit someone can ask to be raised. */
export const isAboutLimits = (error: unknown): boolean =>
  error instanceof ApiError &&
  ["LIMIT_REACHED", "NO_CREDITS", "ACCOUNTS_FULL", "NOT_INVITED"].includes(
    error.code
  );

/** How to get an account when there is no room, or more credits and limits. */
export function AskForMore({ what }: { what: "account" | "limits" }) {
  const { t } = useTranslation();
  // Without the session, as it also shows to people who have no account
  const owner = useQuery({
    queryKey: ["systemOwner"],
    staleTime: Infinity,
    queryFn: async () =>
      (await graphql<{ systemOwner: SystemOwner }>(queries.systemOwner))
        .systemOwner,
  });
  if (!owner.data) return null;
  const { name, email, donationUrl } = owner.data;
  const title =
    what === "account" ? t("more.getAccount") : t("more.getCredits");
  const subject = `${APP_NAME}: ${
    what === "account" ? t("more.subjectAccount") : t("more.subjectCredits")
  }`;
  return (
    <Panel>
      <Text kind="heading">{title}</Text>
      {donationUrl && email ? (
        <>
          <Text>{t("more.why")}</Text>
          <Text>
            {t(what === "account" ? "more.helpAccount" : "more.helpCredits")}
          </Text>
          <Text tone="muted">{name}</Text>
        </>
      ) : (
        <Text>{t("more.talkTo", { name })}</Text>
      )}
      <Row wrap>
        {donationUrl && (
          <Button
            kind="main"
            icon="heart"
            label={t("more.donate")}
            onPress={() => Linking.openURL(donationUrl)}
          />
        )}
        {email && (
          <Button
            icon="mail"
            label={email}
            onPress={() =>
              Linking.openURL(
                `mailto:${email}?subject=${encodeURIComponent(subject)}`
              )
            }
          />
        )}
      </Row>
    </Panel>
  );
}
