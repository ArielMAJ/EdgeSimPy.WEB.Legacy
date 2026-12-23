import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Button, Field, Notice, Panel, Screen, Text } from "@/components/ui";
import { graphql, mutations } from "@/lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const ask = useMutation({
    mutationFn: () => graphql(mutations.requestPasswordReset, { email }),
  });
  const submit = () => {
    if (email.trim() && !ask.isPending) ask.mutate();
  };
  return (
    <Screen
      narrow
      title="Forgot your password?"
      subtitle="We send you a link to choose a new one."
    >
      <Panel>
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
            <Field
              label="Email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              onSubmitEditing={submit}
            />
            {ask.error && <Notice>{ask.error.message}</Notice>}
            <Button
              kind="main"
              label="Send link"
              disabled={!email.trim()}
              busy={ask.isPending}
              onPress={submit}
            />
          </>
        )}
        <Button
          label="Back to log in"
          onPress={() => router.replace("/login")}
        />
      </Panel>
    </Screen>
  );
}
