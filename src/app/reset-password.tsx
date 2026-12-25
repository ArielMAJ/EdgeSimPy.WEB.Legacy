import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { AuthScreen, PasswordField } from "@/components/auth/AuthScreen";
import { OnlyWithEmails } from "@/components/auth/OnlyWithEmails";
import { Button, Notice, Text } from "@/components/ui";
import { ApiError, graphql, mutations } from "@/lib/api";
import { takeLinkToken } from "@/lib/link-token";
import { PasswordRules } from "@/components/auth/PasswordRules";
import { isGoodPassword } from "@/lib/password";
import { useSession } from "@/lib/session";
import { Failed } from "@/components/Toasts";

export default function ResetPassword() {
  return (
    <OnlyWithEmails>
      <Page />
    </OnlyWithEmails>
  );
}

function Page() {
  const { t } = useTranslation();
  const [token] = useState(takeLinkToken);
  const [password, setPassword] = useState("");
  const { logout } = useSession();
  const good = isGoodPassword(password);
  const reset = useMutation({
    mutationFn: () => graphql(mutations.resetPassword, { token, password }),
    // Every session ended, also the one of this browser
    onSuccess: logout,
  });
  const submit = () => {
    if (good && !reset.isPending) reset.mutate();
  };
  const useless =
    !token ||
    (reset.error instanceof ApiError && reset.error.code === "INVALID_LINK");

  return (
    <AuthScreen title={t("auth.chooseNew")}>
      <>
        {reset.isSuccess ? (
          <>
            <Text>{t("auth.passwordChanged")}</Text>
            <Button
              kind="main"
              roomy
              label={t("auth.logIn")}
              onPress={() => router.replace("/login")}
            />
          </>
        ) : useless ? (
          <>
            <Notice>{reset.error?.message ?? t("auth.incompleteLink")}</Notice>
            <Button
              kind="main"
              roomy
              label={t("auth.anotherLink")}
              onPress={() => router.replace("/forgot-password")}
            />
          </>
        ) : (
          <>
            <PasswordField
              label={t("auth.newPassword")}
              autoComplete="new-password"
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={submit}
            />
            <PasswordRules password={password} />
            <Failed error={reset.error} />
            <Button
              kind="main"
              roomy
              label={t("auth.changePassword")}
              disabled={!good}
              busy={reset.isPending}
              onPress={submit}
            />
          </>
        )}
      </>
    </AuthScreen>
  );
}
