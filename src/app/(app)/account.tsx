import { View } from "react-native";
import { Button, Fetched, Panel, Row, Screen, Text } from "@/components/ui";
import { AskForMore } from "@/components/AskForMore";
import type { Usage } from "@/lib/api";
import { useCurrentUser, useUsage } from "@/lib/data";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";

export default function Account() {
  const { logout } = useSession();
  const usage = useUsage();
  const user = useCurrentUser();
  return (
    <Screen narrow title="Account">
      <Fetched query={user} loading="Loading your account">
        {({ id, name, email }) => (
          <Panel>
            <Text kind="heading">{name}</Text>
            <Text tone="muted">{email}</Text>
            <Text kind="small" tone="muted">
              Account number {id}
            </Text>
          </Panel>
        )}
      </Fetched>
      <Fetched query={usage} loading="Loading your limits">
        {(data) => (
          <Panel>
            <Text kind="heading">What you use</Text>
            {data.scenarios.limit === null && (
              <Text tone="muted">You are an admin, so you have no limits.</Text>
            )}
            <Meter label="Saved scenarios" {...data.scenarios} />
            <Meter label="Saved runs" {...data.savedRuns} />
            <Meter
              label="Runs started in the last 24 hours"
              {...data.runsToday}
            />
            <Meter label="Runs going now" {...data.runsAtOnce} />
          </Panel>
        )}
      </Fetched>
      {user.data && !user.data.isAdmin && <AskForMore what="limits" />}
      <Row>
        <Button icon="log-out" label="Log out" onPress={logout} />
      </Row>
    </Screen>
  );
}

function Meter({ label, used, limit }: Usage & { label: string }) {
  const theme = useTheme();
  const full = limit !== null && used >= limit;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Text style={{ flexShrink: 1 }}>{label}</Text>
        <Text kind="strong">
          {limit === null ? used : `${used} of ${limit}`}
        </Text>
      </Row>
      {limit !== null && (
        <View
          style={{ height: 8, borderRadius: 2, backgroundColor: theme.line }}
        >
          <View
            style={{
              height: 8,
              borderRadius: 2,
              width: `${Math.min(100, (used / Math.max(limit, 1)) * 100)}%`,
              backgroundColor: full ? theme.late : theme.onTime,
            }}
          />
        </View>
      )}
    </View>
  );
}
