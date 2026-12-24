import { router } from "expo-router";
import { View } from "react-native";
import { AskForMore } from "@/components/AskForMore";
import { CreditHistory } from "@/components/Credits";
import {
  Avatar,
  Button,
  Fetched,
  Label,
  Panel,
  Row,
  Screen,
  Text,
} from "@/components/ui";
import type { Usage } from "@/lib/api";
import { useCreditHistory, useCurrentUser, useUsage } from "@/lib/data";
import type { TermName } from "@/lib/glossary";
import { useSession } from "@/lib/session";
import { useIsWide, useTheme } from "@/lib/theme";

export default function Account() {
  const wide = useIsWide();
  const { logout } = useSession();
  const usage = useUsage();
  const user = useCurrentUser();
  const history = useCreditHistory();
  const column = { flex: wide ? 1 : undefined, gap: 14 };
  return (
    <Screen
      title="Account"
      // On a computer they are always on the left
      actions={
        !wide && <Button icon="log-out" label="Log out" onPress={logout} />
      }
    >
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "flex-start" : undefined,
          gap: 14,
        }}
      >
        <View style={column}>
          <Fetched query={user} loading="Loading your account">
            {({ id, name, email }) => (
              <Panel>
                <Row gap={14}>
                  <Avatar name={name} size={52} />
                  <View style={{ flex: 1 }}>
                    <Text kind="title">{name}</Text>
                    <Text tone="muted">
                      {email}, account number {id}
                    </Text>
                  </View>
                </Row>
              </Panel>
            )}
          </Fetched>
          <Fetched query={usage} loading="Loading your limits">
            {(data) => (
              <Panel>
                <Text kind="heading">What you use</Text>
                {data.credits === null && (
                  <Text tone="muted">
                    You are an admin, so you have no limits and don&apos;t use
                    credits.
                  </Text>
                )}
                <Meter
                  label="Saved scenarios"
                  tip="savedScenarios"
                  {...data.scenarios}
                />
                <Meter
                  label="Saved simulations"
                  tip="savedSimulations"
                  {...data.savedRuns}
                />
                <Meter
                  label="Simulations going now"
                  tip="atOnce"
                  {...data.runsAtOnce}
                />
              </Panel>
            )}
          </Fetched>
        </View>
        {usage.data && usage.data.credits !== null && (
          <View style={column}>
            <Panel>
              <Row style={{ justifyContent: "space-between" }}>
                <Label kind="heading" tip="credits">
                  Credits
                </Label>
                <Text kind="title">{usage.data.credits}</Text>
              </Row>
              <Fetched query={history} loading="Loading your credits">
                {(changes) => <CreditHistory changes={changes} />}
              </Fetched>
            </Panel>
            <AskForMore what="limits" />
          </View>
        )}
      </View>
      {!wide && (
        <Button
          icon="info"
          label="About this app"
          onPress={() => router.push("/about")}
        />
      )}
    </Screen>
  );
}

function Meter({
  label,
  tip,
  used,
  limit,
}: Usage & { label: string; tip: TermName }) {
  const theme = useTheme();
  const full = limit !== null && used >= limit;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Label tip={tip}>{label}</Label>
        <Text kind="strong">
          {limit === null ? used : `${used} of ${limit}`}
        </Text>
      </Row>
      {limit !== null && (
        <View
          style={{ height: 8, borderRadius: 4, backgroundColor: theme.edge }}
        >
          <View
            style={{
              height: 8,
              borderRadius: 4,
              width: `${Math.min(100, (used / Math.max(limit, 1)) * 100)}%`,
              backgroundColor: full ? theme.late : theme.onTime,
            }}
          />
        </View>
      )}
    </View>
  );
}
