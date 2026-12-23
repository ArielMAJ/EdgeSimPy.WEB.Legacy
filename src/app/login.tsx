import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { Button, Choice, Field, Notice, Panel, Screen } from "@/components/ui";
import { AskForMore, isAboutLimits } from "@/components/AskForMore";
import { graphql, queries } from "@/lib/api";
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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen
        narrow
        title="EdgeSimPy"
        subtitle="Design a city with servers and users, choose the algorithm that decides where services run, and watch every decision it makes."
      >
        <Network />
        <Panel>
          <Choice<Mode>
            options={[
              { value: "login", label: "Log in" },
              { value: "register", label: "Create account" },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
            }}
          />
          {registering && (
            <Field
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
          <Field
            label="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label="Password"
            secureTextEntry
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
              All the accounts are taken. You can only create one if you were
              given a place.
            </Notice>
          )}
          <Button
            kind="main"
            label={registering ? "Create account" : "Log in"}
            disabled={incomplete}
            busy={busy}
            onPress={submit}
          />
          {!registering && (
            <Button
              label="Forgot your password?"
              onPress={() => router.push("/forgot-password")}
            />
          )}
        </Panel>
        {(full || isAboutLimits(error)) && <AskForMore what="account" />}
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** A small piece of the map the app is about. */
function Network() {
  const theme = useTheme();
  const nodes = [40, 140, 240, 340, 440, 540].map(
    (x, index) => [x, index % 2 ? 24 : 64] as const
  );
  return (
    <View accessible={false} aria-hidden>
      <Svg width="100%" height={88} viewBox="0 0 580 88">
        {nodes.slice(1).map(([x, y], index) => (
          <Line
            key={x}
            x1={nodes[index][0]}
            y1={nodes[index][1]}
            x2={x}
            y2={y}
            stroke={index === 3 ? theme.late : theme.onTime}
            strokeWidth={5}
          />
        ))}
        {nodes.map(([x, y]) => (
          <Circle
            key={x}
            cx={x}
            cy={y}
            r={10}
            fill={theme.surface}
            stroke={theme.ink}
            strokeWidth={4}
          />
        ))}
      </Svg>
    </View>
  );
}
