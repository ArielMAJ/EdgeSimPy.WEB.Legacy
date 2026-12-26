import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Href, Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import {
  FORM_GAP,
  AuthField,
  AuthScreen,
  PasswordField,
  TextLink,
} from "@/components/auth/AuthScreen";
import { ModeSwitch, type Mode } from "@/components/auth/ModeSwitch";
import { PasswordRules } from "@/components/auth/PasswordRules";
import { ProviderButton } from "@/components/auth/ProviderButton";
import { Reveal } from "@/components/motion";
import { Button, Notice, Sheet, Text } from "@/components/ui";
import { AboutTheApp, AboutIgnis } from "@/components/About";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import i18n from "@/i18n";
import { APP_NAME } from "@/lib/about";
import { graphql, queries } from "@/lib/api";
import { useLoginOptions, useProviders, useSomeHave } from "@/lib/data";
import { isGoodPassword } from "@/lib/password";
import { NAMES } from "@/lib/providers";
import { returnTo } from "@/lib/return-to";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toasts";

function GoBack({ account }: { account: string | null }) {
  const [page] = useState(() => returnTo.read(account));
  useEffect(returnTo.clear, []);
  return <Redirect href={page as Href} />;
}

export default function Login() {
  const { t } = useTranslation();
  const session = useSession();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);
  const [about, setAbout] = useState(false);

  const options = useLoginOptions();
  const providers = useProviders();
  const hasOthers = providers.length > 0;
  // Until it is known, it is what there almost always is
  const withPassword = !hasOthers || !!options?.password;
  const sendsEmails = useSomeHave("emails");
  const canRegister = options?.registration !== "nobody";
  const registering = mode === "register" && canRegister;
  const accepts = useQuery({
    queryKey: ["acceptsAccounts"],
    enabled: registering,
    queryFn: async () =>
      (await graphql<{ acceptsAccounts: boolean }>(queries.acceptsAccounts))
        .acceptsAccounts,
  });
  const full =
    registering && (accepts.data === false || options?.registration === "full");
  const invited = registering && options?.registration === "list";

  const { ended, forgetEnding } = session;
  useEffect(() => {
    if (!ended) return;
    toast.show(
      ended === "elsewhere" ? t("auth.elsewhere") : i18n.t("errors:expired"),
      "late"
    );
    forgetEnding();
  }, [ended, forgetEnding, t]);

  if (session.token) return <GoBack account={session.account} />;

  const incomplete =
    !email.trim() ||
    !password ||
    (registering && (!/\S\s+\S/.test(name) || !isGoodPassword(password)));

  const submit = async () => {
    if (incomplete || busy) return;
    setBusy(true);
    toast.hide(error?.message);
    setError(null);
    let isCreated = false;
    try {
      if (registering) {
        await session.register(name, email, password);
        isCreated = true;
      }
      await session.login(email, password);
    } catch (problem) {
      // Creating it again would only say that there is already one with this email
      if (isCreated) {
        setMode("login");
        toast.show(t("auth.created"), "late");
        return;
      }
      setError(problem as Error);
      toast.show((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      title={registering ? t("auth.createYour") : t("auth.welcomeBack")}
      subtitle={registering ? t("auth.itIsFree") : undefined}
    >
      <Reveal open={withPassword} gap={FORM_GAP}>
        <View style={{ gap: FORM_GAP }}>
          <Reveal open={canRegister} gap={FORM_GAP}>
            <ModeSwitch
              mode={mode}
              onChange={(next) => {
                setMode(next);
                setError(null);
              }}
            />
          </Reveal>
          <Reveal open={registering} gap={FORM_GAP}>
            <AuthField
              label={t("auth.name")}
              hint={
                name.trim() && !/\S\s+\S/.test(name)
                  ? t("auth.addSurname")
                  : undefined
              }
              autoComplete="name"
              value={name}
              onChangeText={setName}
            />
          </Reveal>
          <AuthField
            label={t("common.email")}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <PasswordField
            label={t("common.password")}
            autoComplete={registering ? "new-password" : "current-password"}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
          />
          <Reveal open={registering} gap={FORM_GAP}>
            <PasswordRules password={password} />
          </Reveal>
          <Reveal open={full} gap={FORM_GAP}>
            <Notice tone="late">{t("auth.full")}</Notice>
          </Reveal>
          <Reveal open={invited && !full} gap={FORM_GAP}>
            <Notice tone="late">{t("auth.invited")}</Notice>
          </Reveal>
          <Button
            kind="main"
            roomy
            label={registering ? t("auth.createAccount") : t("auth.logIn")}
            disabled={incomplete}
            busy={busy}
            onPress={submit}
          />
        </View>
      </Reveal>
      <Reveal open={hasOthers} gap={FORM_GAP}>
        {hasOthers && (
          <View style={{ gap: 10 }}>
            {withPassword && (
              <Text tone="muted" style={{ textAlign: "center" }}>
                {t("arta.or")}
              </Text>
            )}
            {providers.map(({ provider, login }) => (
              <ProviderButton
                key={provider}
                roomy
                provider={provider}
                login={login}
                label={t("arta.continue", { who: NAMES[provider] })}
              />
            ))}
          </View>
        )}
      </Reveal>
      <Reveal
        open={withPassword && !registering && !!sendsEmails}
        gap={FORM_GAP}
      >
        <TextLink
          label={t("auth.forgot")}
          onPress={() => router.push("/forgot-password")}
        />
      </Reveal>
      <Reveal open={!canRegister} gap={FORM_GAP}>
        <Text tone="muted" style={{ textAlign: "center" }}>
          {t("auth.closed")}
        </Text>
      </Reveal>
      <Reveal open={full || isAboutLimits(error)} gap={FORM_GAP}>
        <AskForMore what="account" />
      </Reveal>
      <TextLink label={t("auth.aboutThisApp")} onPress={() => setAbout(true)} />
      <Sheet
        open={about}
        title={t("about.title", { app: APP_NAME })}
        onClose={() => setAbout(false)}
      >
        <AboutTheApp />
        <AboutIgnis />
      </Sheet>
    </AuthScreen>
  );
}
