import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useGoTo } from "@/components/auth/ProviderButton";
import { ProviderMark } from "@/components/auth/ProviderMark";
import { Button, Fetched, Icon, Panel, Row, Text } from "@/components/ui";
import { graphql, mutations, queries } from "@/lib/api";
import type { ArtaLogin } from "@/lib/arta";
import {
  type LoginOptions,
  useCurrentUser,
  useIHave,
  useLoginOptions,
  useProviders,
} from "@/lib/data";
import { NAMES, type Provider } from "@/lib/providers";
import { useSession } from "@/lib/session";
import { RADIUS, useTheme } from "@/lib/theme";
import { toast } from "@/lib/toasts";

interface Connected {
  providers: string[];
  hasPassword: boolean;
}

const MARK = 40;

/** An account of somewhere else that can log in to this one. */
function Outside({
  provider,
  login,
  isConnected,
  withPassword,
  sendsEmails,
}: {
  provider: Provider;
  login: ArtaLogin;
  isConnected: boolean;
  /** Without one, what is connected can be the only way in */
  withPassword: boolean;
  sendsEmails: boolean;
}) {
  const { t } = useTranslation();
  const { account, request } = useSession();
  const queryClient = useQueryClient();
  const { go, busy } = useGoTo(provider, login, account);
  const who = NAMES[provider];
  const name = t("arta.account", { who });
  const disconnect = useMutation({
    mutationFn: () => request(mutations.disconnectLogin, { provider }),
    onSuccess: () => {
      toast.show(t("arta.disconnected", { who }), "info");
      return queryClient.invalidateQueries({ queryKey: ["connectedLogins"] });
    },
    onError: (problem) => toast.show(problem.message),
  });
  return (
    <Line
      name={name}
      mark={<ProviderMark provider={provider} size={MARK} />}
      isOn={isConnected}
      state={t(isConnected ? "connected.on" : "connected.off")}
      why={
        isConnected && !withPassword
          ? t(sendsEmails ? "connected.onlyOne" : "connected.onlyOneNow")
          : undefined
      }
    >
      <Button
        label={t(isConnected ? "connected.disconnect" : "connected.connect")}
        spoken={t(
          isConnected ? "connected.disconnectThis" : "connected.connectThis",
          { name }
        )}
        disabled={isConnected && !withPassword}
        busy={busy || disconnect.isPending}
        onPress={isConnected ? () => disconnect.mutate() : go}
      />
    </Line>
  );
}

/** Every way that the person has to log in, when there is more than the password. */
export function ConnectedAccounts() {
  const { t } = useTranslation();
  const { request } = useSession();
  const options = useLoginOptions();
  const hasOthers = useProviders().length > 0;
  const connected = useQuery({
    queryKey: ["connectedLogins"],
    enabled: hasOthers,
    queryFn: async () =>
      (await request<{ connectedLogins: Connected }>(queries.connectedLogins))
        .connectedLogins,
  });
  if (!options || !hasOthers) return null;
  return (
    <Fetched query={connected} loading={t("connected.loading")}>
      {(logins) => <Accounts options={options} logins={logins} />}
    </Fetched>
  );
}

function Accounts({
  options,
  logins,
}: {
  options: LoginOptions;
  logins: Connected;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const user = useCurrentUser();
  const providers = useProviders();
  const withPassword = options.password && logins.hasPassword;
  const sendsEmails = useIHave("emails");
  const email = user.data?.email;
  // By email, so that whoever finds this page open doesn't choose one
  const addPassword = useMutation({
    mutationFn: () => graphql(mutations.requestPasswordReset, { email }),
    onError: (problem) => toast.show(problem.message),
  });
  return (
    <Panel>
      <View style={{ gap: 2 }}>
        <Text kind="heading">{t("connected.title")}</Text>
        <Text tone="muted">{t("connected.text")}</Text>
      </View>
      {/* The last line has room that the panel already gives */}
      <View style={{ marginBottom: -12 }}>
        {options.password && (
          <Line
            name={t("connected.password")}
            mark={
              <View
                style={{
                  width: MARK,
                  height: MARK,
                  borderRadius: RADIUS.control + 3,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme.sunken,
                }}
              >
                <Icon name="lock" color={theme.muted} size={18} />
              </View>
            }
            isOn={withPassword}
            state={
              withPassword
                ? (email ?? t("connected.on"))
                : t("connected.noPassword")
            }
            why={
              addPassword.isSuccess
                ? t("connected.passwordSent", { email })
                : undefined
            }
          >
            {!withPassword && sendsEmails && email && (
              <Button
                label={t(
                  addPassword.isSuccess
                    ? "notice.sendAgain"
                    : "connected.addPassword"
                )}
                busy={addPassword.isPending}
                onPress={() => addPassword.mutate()}
              />
            )}
          </Line>
        )}
        {providers.map(({ provider, login }) => (
          <Outside
            key={provider}
            provider={provider}
            login={login}
            isConnected={logins.providers.includes(provider)}
            withPassword={withPassword}
            sendsEmails={!!sendsEmails}
          />
        ))}
      </View>
    </Panel>
  );
}

/** One way to log in, with its state and what can be done about it. */
function Line({
  name,
  mark,
  isOn,
  state,
  why,
  children,
}: {
  name: string;
  mark: ReactNode;
  isOn: boolean;
  state: string;
  /** What there is to know about its button */
  why?: string;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        paddingVertical: 12,
        gap: 8,
        borderTopWidth: 1,
        borderTopColor: theme.edge,
      }}
    >
      <Row gap={12}>
        {mark}
        <View style={{ flex: 1, gap: 1 }}>
          <Text kind="strong">{name}</Text>
          <Row gap={5}>
            {isOn && (
              <Icon name="check-circle" color={theme.onTime} size={13} />
            )}
            <Text
              kind="small"
              tone="muted"
              numberOfLines={1}
              style={{ flexShrink: 1 }}
            >
              {state}
            </Text>
          </Row>
        </View>
        {children}
      </Row>
      {why && (
        <Text kind="small" tone="muted">
          {why}
        </Text>
      )}
    </View>
  );
}
