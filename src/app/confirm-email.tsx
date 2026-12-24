import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { OnlyWithEmails } from "@/components/auth/OnlyWithEmails";
import { Button, Loading, Notice, Text } from "@/components/ui";
import { graphql, mutations } from "@/lib/api";
import { takeLinkToken } from "@/lib/link-token";
import { useSession } from "@/lib/session";

export default function ConfirmEmail() {
  return (
    <OnlyWithEmails>
      <Page />
    </OnlyWithEmails>
  );
}

function Page() {
  const [token] = useState(takeLinkToken);
  const session = useSession();
  const queryClient = useQueryClient();
  // A query and not a mutation, so it runs by itself and only once for each link
  const confirm = useQuery({
    queryKey: ["confirmEmail", token],
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async () => {
      await graphql(mutations.confirmEmail, { token });
      await queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      return true;
    },
  });
  const problem = token
    ? confirm.error?.message
    : "This link is not complete. Open it again from the email.";

  return (
    <AuthScreen title="Confirm your email">
      {!problem && !confirm.data ? (
        <Loading label="Confirming your email" />
      ) : (
        <>
          {problem ? (
            <>
              <Notice>{problem}</Notice>
              <Text>
                If your email isn&apos;t confirmed yet, the app shows a button
                to get another link after you log in.
              </Text>
            </>
          ) : (
            <Text>Your email is confirmed. You can run simulations now.</Text>
          )}
          <Button
            kind="main"
            roomy
            label={session.token ? "Open EdgeSimPy" : "Log in"}
            onPress={() => router.replace(session.token ? "/" : "/login")}
          />
        </>
      )}
    </AuthScreen>
  );
}
