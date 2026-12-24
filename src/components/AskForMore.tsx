import { useQuery } from "@tanstack/react-query";
import { Linking } from "react-native";
import { ApiError, SystemOwner, graphql, queries } from "@/lib/api";
import { APP_NAME } from "@/lib/about";
import { Button, Panel, Row, Text } from "./ui";

/** Whether an error is about a limit someone can ask to be raised. */
export const isAboutLimits = (error: unknown): boolean =>
  error instanceof ApiError &&
  ["LIMIT_REACHED", "NO_CREDITS", "ACCOUNTS_FULL"].includes(error.code);

/** How to get an account when there is no room, or more credits and limits. */
export function AskForMore({ what }: { what: "account" | "limits" }) {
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
  const title = what === "account" ? "Get an account" : "Get more credits";
  const subject = `${APP_NAME}: ${what === "account" ? "new account" : "more credits"}`;
  return (
    <Panel>
      <Text kind="heading">{title}</Text>
      <Text>
        {donationUrl && email
          ? `Donate to ${name} on GitHub, then send an email saying ${
              what === "account"
                ? "which address you want to use."
                : "how many credits you need, or which limit is too low."
            }`
          : `Talk to ${name}.`}
      </Text>
      <Row wrap>
        {donationUrl && (
          <Button
            kind="main"
            icon="heart"
            label="Donate on GitHub"
            onPress={() => Linking.openURL(donationUrl)}
          />
        )}
        {email && (
          <Button
            icon="mail"
            label={`Email ${email}`}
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
