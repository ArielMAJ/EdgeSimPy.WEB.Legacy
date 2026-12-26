import { useTranslation } from "react-i18next";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import {
  AuthScreen,
  PasswordField,
  TextLink,
} from "@/components/auth/AuthScreen";
import { Button, Loading, Notice, Text } from "@/components/ui";
import { graphql, mutations } from "@/lib/api";
import { goToArta, takeArtaReturn } from "@/lib/arta";
import { useLoginOptions, useSomeHave } from "@/lib/data";
import { leaveForGood } from "@/lib/leave";
import { NAMES } from "@/lib/providers";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toasts";

interface Answer {
  login: { accessToken: string } | null;
  ticket: string | null;
  email: string | null;
}

/** Where ARTA, Google and Apple come back to. */
export default function BackFromArta() {
  const { t } = useTranslation();
  const [{ provider, isNew, input, gaveUp, failed, connecting }] =
    useState(takeArtaReturn);
  const who = NAMES[provider];
  const { token, account, enter } = useSession();
  const [password, setPassword] = useState("");
  const sendsEmails = useSomeHave("emails");

  const finish = useCallback(
    async (login: { accessToken: string }) => {
      await enter(login.accessToken);
      if (connecting !== null) toast.show(t("arta.connected", { who }), "info");
      // The login page knows where the person was
      router.replace(connecting === null ? "/login" : "/account");
    },
    [connecting, enter, t, who]
  );

  const isRead = token !== undefined;
  // Someone else logged in here in the meantime
  const isOther = connecting !== null && isRead && account !== connecting;
  // A query and not a mutation, so it runs by itself and only once for each code
  const opening = useQuery({
    queryKey: ["openWithArta", input?.code],
    enabled: !!input && isRead && !isOther,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async () => {
      const { openWithArta } = await graphql<{ openWithArta: Answer }>(
        mutations.openWithArta,
        { input },
        connecting === null ? null : token
      );
      if (openWithArta.login) await finish(openWithArta.login);
      return openWithArta;
    },
  });
  const joining = useMutation({
    mutationFn: async () => {
      const { connectArta } = await graphql<{
        connectArta: { accessToken: string };
      }>(mutations.connectArta, { ticket: opening.data?.ticket, password });
      await finish(connectArta);
    },
    onError: (problem) => toast.show(problem.message),
  });

  const options = useLoginOptions();
  useEffect(() => {
    if (!isNew || !isRead || !options) return;
    const toLogin = () => router.replace("/login");
    if (token || !options.arta) toLogin();
    else goToArta("arta", options.arta, null, leaveForGood).catch(toLogin);
  }, [isNew, isRead, !options]);

  const problem = gaveUp
    ? t("arta.gaveUp", { who })
    : failed
      ? t("arta.failed", { who })
      : (!input && !isNew) || isOther
        ? t("arta.beginAgain")
        : opening.error?.message;
  const back = () =>
    router.replace(connecting !== null && token ? "/account" : "/login");

  if (opening.data?.ticket) {
    const join = () => {
      if (password && !joining.isPending) joining.mutate();
    };
    return (
      <AuthScreen
        title={connecting === null ? t("arta.alreadyHere") : t("arta.isItYou")}
        subtitle={
          connecting === null
            ? t("arta.alreadyHereWhy", { who, email: opening.data.email })
            : t("arta.isItYouWhy", { who, email: opening.data.email })
        }
      >
        <PasswordField
          label={t("arta.passwordHere")}
          autoComplete="current-password"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={join}
        />
        <Button
          kind="main"
          roomy
          label={t("arta.connectBoth")}
          disabled={!password}
          busy={joining.isPending}
          onPress={join}
        />
        {sendsEmails && (
          <TextLink
            label={t("auth.forgot")}
            onPress={() => router.push("/forgot-password")}
          />
        )}
        <TextLink
          label={connecting === null ? t("auth.backToLogIn") : t("arta.back")}
          onPress={back}
        />
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title={t("arta.title", { who })}>
      {problem ? (
        <>
          <Notice tone={gaveUp ? "late" : undefined}>{problem}</Notice>
          {isAboutLimits(opening.error) && <AskForMore what="account" />}
          <Button kind="main" roomy label={t("arta.back")} onPress={back} />
        </>
      ) : (
        <Loading label={t("arta.opening")} />
      )}
    </AuthScreen>
  );
}
