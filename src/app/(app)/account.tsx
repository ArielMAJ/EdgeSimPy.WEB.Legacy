import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { ConnectedAccounts } from "@/components/ConnectedAccounts";
import { AskForMore } from "@/components/AskForMore";
import { PreferencesPanel } from "@/components/Preferences";
import { CreditHistory } from "@/components/Credits";
import { Pointed } from "@/components/motion";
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
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";

export default function Account() {
  const { t } = useTranslation();
  const wide = useIsWide();
  const theme = useTheme();
  const { see } = useLocalSearchParams<{ see?: string }>();
  const { logout } = useSession();
  const usage = useUsage();
  const user = useCurrentUser();
  const history = useCreditHistory();
  const column = { flex: wide ? 1 : undefined, gap: 14 };
  return (
    <Screen
      title={t("nav.account")}
      // On a computer they are always on the left
      actions={
        !wide && (
          <Button icon="log-out" label={t("nav.logOut")} onPress={logout} />
        )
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
          <Fetched query={user} loading={t("account.loading")}>
            {({ name, email }) => (
              <Panel>
                <Row gap={14}>
                  <Avatar name={name} size={52} />
                  <View style={{ flex: 1 }}>
                    <Text kind="title">{name}</Text>
                    <Text tone="muted">{email}</Text>
                  </View>
                </Row>
              </Panel>
            )}
          </Fetched>
          <Fetched query={usage} loading={t("account.loadingLimits")}>
            {(data) => (
              <Panel>
                <Text kind="heading">{t("account.whatYouUse")}</Text>
                {data.credits === null && (
                  <Text tone="muted">{t("account.isAdmin")}</Text>
                )}
                <Meter
                  label={t("account.savedScenarios")}
                  tip="savedScenarios"
                  {...data.scenarios}
                />
                <Meter
                  label={t("account.savedAlgorithms")}
                  tip="savedAlgorithms"
                  {...data.algorithms}
                />
                <Meter
                  label={t("account.savedSimulations")}
                  tip="savedSimulations"
                  {...data.savedRuns}
                />
                <Meter
                  label={t("account.goingNow")}
                  tip="atOnce"
                  {...data.runsAtOnce}
                />
              </Panel>
            )}
          </Fetched>
          <ConnectedAccounts />
          <PreferencesPanel />
        </View>
        {usage.data && usage.data.credits !== null && (
          <View style={column}>
            <Pointed
              on={see === "credits"}
              color={theme.accent}
              radius={RADIUS.panel}
              onSeen={() => router.setParams({ see: undefined })}
            >
              <Panel>
                <Row style={{ justifyContent: "space-between" }}>
                  <Label kind="heading" tip="credits">
                    {t("credits.title")}
                  </Label>
                  <Text kind="title">{usage.data.credits}</Text>
                </Row>
                <Fetched query={history} loading={t("account.loadingCredits")}>
                  {(changes) => <CreditHistory changes={changes} />}
                </Fetched>
              </Panel>
            </Pointed>
            <AskForMore what="limits" />
          </View>
        )}
      </View>
      {!wide && (
        <Button
          icon="info"
          label={t("auth.aboutThisApp")}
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
  const { t } = useTranslation();
  const theme = useTheme();
  const full = limit !== null && used >= limit;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Label tip={tip}>{label}</Label>
        <Text kind="strong">
          {limit === null ? used : t("common.amountOf", { used, total: limit })}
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
