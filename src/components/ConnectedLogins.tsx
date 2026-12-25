import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArtaButton } from "@/components/auth/ArtaButton";
import { Button, Fetched, Panel, Text } from "@/components/ui";
import { mutations, queries } from "@/lib/api";
import { useLoginOptions } from "@/lib/data";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toasts";

interface Connected {
  arta: boolean;
  hasPassword: boolean;
}

/** The ARTA account of who is logged in, when this login is on. */
export function ConnectedLogins() {
  const { t } = useTranslation();
  const { account, request } = useSession();
  const queryClient = useQueryClient();
  const arta = useLoginOptions()?.arta;
  const connected = useQuery({
    queryKey: ["connectedLogins"],
    enabled: !!arta,
    queryFn: async () =>
      (await request<{ connectedLogins: Connected }>(queries.connectedLogins))
        .connectedLogins,
  });
  const disconnect = useMutation({
    mutationFn: () => request(mutations.disconnectArta),
    onSuccess: () => {
      toast.show(t("arta.disconnected"), "info");
      return queryClient.invalidateQueries({ queryKey: ["connectedLogins"] });
    },
    onError: (problem) => toast.show(problem.message),
  });
  if (!arta) return null;
  return (
    <Fetched query={connected} loading={t("arta.loading")}>
      {(logins) => (
        <Panel>
          <Text kind="heading">{t("arta.account")}</Text>
          <Text tone="muted">
            {!logins.arta
              ? t("arta.notConnected")
              : logins.hasPassword
                ? t("arta.isConnected")
                : t("arta.isTheOnlyOne")}
          </Text>
          {logins.arta ? (
            <Button
              label={t("arta.disconnect")}
              disabled={!logins.hasPassword}
              busy={disconnect.isPending}
              onPress={() => disconnect.mutate()}
            />
          ) : (
            <ArtaButton
              arta={arta}
              connecting={account}
              label={t("arta.connect")}
            />
          )}
        </Panel>
      )}
    </Fetched>
  );
}
