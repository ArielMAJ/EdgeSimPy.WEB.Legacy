import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  AuthField,
  AuthScreen,
  PasswordField,
  TextLink,
} from "@/components/auth/AuthScreen";
import { Button, Notice, Text } from "@/components/ui";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { graphql, queries } from "@/lib/api";
import { useIsOnForSome } from "@/lib/data";
import { missingInPassword } from "@/lib/password";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";

type Mode = "login" | "register";

export default function Login() {
  const session = useSession();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);

  const sendsEmails = useIsOnForSome("emails");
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
      title={registering ? "Create your account" : "Welcome back"}
      subtitle={
        registering
          ? "It is free, and an example city is ready to try."
          : undefined
      }
    >
      <ModeSwitch
        mode={mode}
        onChange={(next) => {
          setMode(next);
          setError(null);
        }}
      />
      {registering && (
        <AuthField
          label="Name and surname"
          hint={
            name.trim() && !/\S\s+\S/.test(name)
              ? "Add your surname too"
              : undefined
          }
          autoComplete="name"
          value={name}
          onChangeText={setName}
        />
      )}
      <AuthField
        label="Email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <PasswordField
        label="Password"
        autoComplete={registering ? "new-password" : "current-password"}
        hint={
          !registering
            ? undefined
            : missing.length
              ? `Still needs ${missing.join(", ")}`
              : "This password is good"
        }
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={submit}
      />
      {error && <Notice>{error.message}</Notice>}
      {full && !error && (
        <Notice tone="late">
          All the accounts are taken. You can only create one if you were given
          a place.
        </Notice>
      )}
      <Button
        kind="main"
        roomy
        label={registering ? "Create account" : "Log in"}
        disabled={incomplete}
        busy={busy}
        onPress={submit}
      />
      {!registering && sendsEmails && (
        <TextLink
          label="Forgot your password?"
          onPress={() => router.push("/forgot-password")}
        />
      )}
      {(full || isAboutLimits(error)) && <AskForMore what="account" />}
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
  const theme = useTheme();
  const options: [Mode, string][] = [
    ["login", "Log in"],
    ["register", "Create account"],
  ];
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: "row",
        padding: 4,
        borderRadius: 12,
        backgroundColor: theme.ground,
      }}
    >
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
              borderRadius: 8,
              backgroundColor: chosen ? theme.surface : "transparent",
            }}
          >
            <Text kind="strong" tone={chosen ? "ink" : "muted"}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
