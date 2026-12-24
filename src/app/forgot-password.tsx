import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import {
  AuthField,
  AuthScreen,
  FORM_GAP,
  TextLink,
} from "@/components/auth/AuthScreen";
import { OnlyWithEmails } from "@/components/auth/OnlyWithEmails";
import { Reveal } from "@/components/motion";
import { Button, Notice, Text } from "@/components/ui";
import { graphql, mutations } from "@/lib/api";

export default function ForgotPassword() {
  return (
    <OnlyWithEmails>
      <Page />
    </OnlyWithEmails>
  );
}

function Page() {
  const [email, setEmail] = useState("");
  const ask = useMutation({
    mutationFn: () => graphql(mutations.requestPasswordReset, { email }),
  });
  const submit = () => {
    if (email.trim() && !ask.isPending) ask.mutate();
  };
  return (
    <AuthScreen
      title="Forgot your password?"
      subtitle="We send you a link to choose a new one."
    >
      <>
        {ask.isSuccess ? (
          <>
            <Text kind="heading">Look at your email</Text>
            <Text>
              If {email.trim()} has an account, a link is on its way. It works
              once, for 1 hour. Look in the spam folder too.
            </Text>
          </>
        ) : (
          <>
            <AuthField
              label="Email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              onSubmitEditing={submit}
            />
            <Reveal open={!!ask.error} gap={FORM_GAP}>
              <Notice>{ask.error?.message}</Notice>
            </Reveal>
            <Button
              kind="main"
              roomy
              label="Send link"
              disabled={!email.trim()}
              busy={ask.isPending}
              onPress={submit}
            />
          </>
        )}
        <TextLink
          label="Back to log in"
          onPress={() => router.replace("/login")}
        />
      </>
    </AuthScreen>
  );
}
