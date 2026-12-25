import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { AuthField, AuthScreen, TextLink } from "@/components/auth/AuthScreen";
import { OnlyWithEmails } from "@/components/auth/OnlyWithEmails";
import { Button, Text } from "@/components/ui";
import { graphql, mutations } from "@/lib/api";
import { Failed } from "@/components/Toasts";

export default function ForgotPassword() {
  return (
    <OnlyWithEmails>
      <Page />
    </OnlyWithEmails>
  );
}

function Page() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const ask = useMutation({
    mutationFn: () => graphql(mutations.requestPasswordReset, { email }),
  });
  const submit = () => {
    if (email.trim() && !ask.isPending) ask.mutate();
  };
  return (
    <AuthScreen title={t("auth.forgot")} subtitle={t("auth.weSendLink")}>
      <>
        {ask.isSuccess ? (
          <>
            <Text kind="heading">{t("auth.lookAtEmail")}</Text>
            <Text>{t("auth.linkOnWay", { email: email.trim() })}</Text>
          </>
        ) : (
          <>
            <AuthField
              label={t("common.email")}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              onSubmitEditing={submit}
            />
            <Failed error={ask.error} />
            <Button
              kind="main"
              roomy
              label={t("auth.sendLink")}
              disabled={!email.trim()}
              busy={ask.isPending}
              onPress={submit}
            />
          </>
        )}
        <TextLink
          label={t("auth.backToLogIn")}
          onPress={() => router.replace("/login")}
        />
      </>
    </AuthScreen>
  );
}
