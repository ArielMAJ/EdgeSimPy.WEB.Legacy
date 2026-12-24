import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { AuthScreen, PasswordField } from "@/components/auth/AuthScreen";
import { OnlyWithEmails } from "@/components/auth/OnlyWithEmails";
import { Button, Notice, Text } from "@/components/ui";
import { ApiError, graphql, mutations } from "@/lib/api";
import { takeLinkToken } from "@/lib/link-token";
import { missingInPassword } from "@/lib/password";
import { useSession } from "@/lib/session";

export default function ResetPassword() {
  return (
    <OnlyWithEmails>
      <Page />
    </OnlyWithEmails>
  );
}

function Page() {
  const [token] = useState(takeLinkToken);
  const [password, setPassword] = useState("");
  const { logout } = useSession();
  const missing = missingInPassword(password);
  const reset = useMutation({
    mutationFn: () => graphql(mutations.resetPassword, { token, password }),
    // Every session ended, also the one of this browser
    onSuccess: logout,
  });
  const submit = () => {
    if (!missing.length && !reset.isPending) reset.mutate();
  };
  const useless =
    !token ||
    (reset.error instanceof ApiError && reset.error.code === "INVALID_LINK");

  return (
    <AuthScreen title="Choose a new password">
      <>
        {reset.isSuccess ? (
          <>
            <Text>
              Your password was changed, and every device was logged out.
            </Text>
            <Button
              kind="main"
              roomy
              label="Log in"
              onPress={() => router.replace("/login")}
            />
          </>
        ) : useless ? (
          <>
            <Notice>
              {reset.error?.message ??
                "This link is not complete. Open it again from the email."}
            </Notice>
            <Button
              kind="main"
              roomy
              label="Ask for another link"
              onPress={() => router.replace("/forgot-password")}
            />
          </>
        ) : (
          <>
            <PasswordField
              label="New password"
              autoComplete="new-password"
              hint={
                missing.length
                  ? `Still needs ${missing.join(", ")}`
                  : "This password is good"
              }
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={submit}
            />
            {reset.error && <Notice>{reset.error.message}</Notice>}
            <Button
              kind="main"
              roomy
              label="Change password"
              disabled={missing.length > 0}
              busy={reset.isPending}
              onPress={submit}
            />
          </>
        )}
      </>
    </AuthScreen>
  );
}
