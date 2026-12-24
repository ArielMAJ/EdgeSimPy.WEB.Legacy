import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  FORM_GAP,
  AuthField,
  AuthScreen,
  PasswordField,
  TextLink,
} from "@/components/auth/AuthScreen";
import { Reveal, Thumb } from "@/components/motion";
import { Button, Notice, Sheet, Text } from "@/components/ui";
import { AboutThisApp, AboutTheSimulator } from "@/components/About";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { APP_NAME } from "@/lib/about";
import { graphql, queries } from "@/lib/api";
import { useSomeHave } from "@/lib/data";
import { missingInPassword } from "@/lib/password";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";

type Mode = "login" | "register";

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

  const sendsEmails = useSomeHave("emails");
  const registering = mode === "register";
  const accepts = useQuery({
    queryKey: ["acceptsAccounts"],
    enabled: registering,
    queryFn: async () =>
      (await graphql<{ acceptsAccounts: boolean }>(queries.acceptsAccounts))
        .acceptsAccounts,
  });
  const full = registering && accepts.data === false;

  if (session.token) return <Redirect href="/" />;

  const missing = registering ? missingInPassword(password) : [];
  const incomplete =
    !email.trim() ||
    !password ||
    (registering && (!/\S\s+\S/.test(name) || missing.length > 0));

  const submit = async () => {
    if (incomplete || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (registering) await session.register(name, email, password);
      else await session.login(email, password);
    } catch (problem) {
      setError(problem as Error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      title={registering ? t("auth.createYour") : t("auth.welcomeBack")}
      subtitle={registering ? t("auth.itIsFree") : undefined}
    >
      <ModeSwitch
        mode={mode}
        onChange={(next) => {
          setMode(next);
          setError(null);
        }}
      />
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
        hint={
          !registering
            ? undefined
            : missing.length
              ? t("auth.stillNeeds", { list: missing.join(", ") })
              : t("auth.goodPassword")
        }
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
      />
      <Reveal open={!!error} gap={FORM_GAP}>
        <Notice>{error?.message}</Notice>
      </Reveal>
      <Reveal open={full && !error} gap={FORM_GAP}>
        <Notice tone="late">{t("auth.full")}</Notice>
      </Reveal>
      <Button
        kind="main"
        roomy
        label={registering ? t("auth.createAccount") : t("auth.logIn")}
        disabled={incomplete}
        busy={busy}
        onPress={submit}
      />
      <Reveal open={!registering && !!sendsEmails} gap={FORM_GAP}>
        <TextLink
          label={t("auth.forgot")}
          onPress={() => router.push("/forgot-password")}
        />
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
        <AboutThisApp />
        <AboutTheSimulator />
      </Sheet>
    </AuthScreen>
  );
}

function ModeSwitch({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const options: [Mode, string][] = [
    ["login", t("auth.logIn")],
    ["register", t("auth.createAccount")],
  ];
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        padding: 4,
        borderRadius: 12,
        backgroundColor: theme.ground,
      }}
    >
      <View style={{ flexDirection: "row" }}>
        <Thumb
          index={options.findIndex(([value]) => value === mode)}
          count={options.length}
          style={{ borderRadius: 8, backgroundColor: theme.surface }}
        />
        {options.map(([value, label]) => {
          const chosen = value === mode;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              onPress={() => onChange(value)}
              style={{
                flex: 1,
                minHeight: 40,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text kind="strong" tone={chosen ? "ink" : "muted"}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
