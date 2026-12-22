import { useQuery } from "@tanstack/react-query";
import { Button, Fetched, Panel, Row, Screen, Text } from "@/components/ui";
import { queries } from "@/lib/api";
import { useSession } from "@/lib/session";

export default function Account() {
  const { request, logout } = useSession();
  const user = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () =>
      (
        await request<{ currentUser: { name: string; email: string } }>(
          queries.currentUser
        )
      ).currentUser,
  });
  return (
    <Screen narrow title="Account">
      <Fetched query={user} loading="Loading your account">
        {({ name, email }) => (
          <Panel>
            <Text kind="heading">{name}</Text>
            <Text tone="muted">{email}</Text>
          </Panel>
        )}
      </Fetched>
      <Row>
        <Button icon="log-out" label="Log out" onPress={logout} />
      </Row>
    </Screen>
  );
}
