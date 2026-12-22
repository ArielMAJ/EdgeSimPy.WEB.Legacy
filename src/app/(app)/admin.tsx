import { useState } from "react";
import { View } from "react-native";
import {
  Button,
  ConfirmSheet,
  Fetched,
  Field,
  Notice,
  NumberField,
  Panel,
  Row,
  Screen,
  Sheet,
  Text,
  Toggle,
} from "@/components/ui";
import type { Grant, Limits, LimitsInUse, OwnLimits } from "@/lib/api";
import {
  useAdmin,
  useChangeLimits,
  useCurrentUser,
  useDeleteGrant,
  useSaveGrant,
} from "@/lib/data";
import { useIsWide, useTheme } from "@/lib/theme";

const HIGHEST = 1_000_000;

const OF_EACH_ACCOUNT: [keyof OwnLimits, string][] = [
  ["maxScenarios", "Saved scenarios"],
  ["maxSavedRuns", "Saved runs"],
  ["maxRunsPerDay", "Runs in 24 hours"],
  ["maxRunsAtOnce", "Runs at the same time"],
];

export default function Admin() {
  const user = useCurrentUser();
  return (
    <Screen
      title="Admin"
      subtitle="Changes apply at once. Admins have no limits."
    >
      <Fetched query={user} loading="Checking your account">
        {({ isAdmin }) =>
          isAdmin ? (
            <Everything />
          ) : (
            <Panel>
              <Text>Only admins can see this page.</Text>
            </Panel>
          )
        }
      </Fetched>
    </Screen>
  );
}

function Everything() {
  const admin = useAdmin();
  const wide = useIsWide();
  return (
    <Fetched query={admin} loading="Loading the limits">
      {({ limits, grants }) => (
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            alignItems: wide ? "flex-start" : undefined,
            gap: 16,
          }}
        >
          <View style={{ flex: wide ? 1 : undefined }}>
            {/* Starts again from what was saved, also by another admin */}
            <LimitsForm key={JSON.stringify(limits.limits)} inUse={limits} />
          </View>
          <View style={{ flex: wide ? 1 : undefined }}>
            <People grants={grants} everyone={limits.limits} />
          </View>
        </View>
      )}
    </Fetched>
  );
}

function LimitsForm({ inUse }: { inUse: LimitsInUse }) {
  const [draft, setDraft] = useState(inUse.limits);
  const change = useChangeLimits();
  const names = Object.keys(draft) as (keyof Limits)[];
  const isLike = (other: Limits) =>
    names.every((name) => draft[name] === other[name]);
  const field = (name: keyof Limits, label: string, hint?: string) => (
    <NumberField
      key={name}
      label={label}
      hint={hint}
      value={draft[name]}
      onChange={(value) => setDraft({ ...draft, [name]: value })}
      max={HIGHEST}
    />
  );
  return (
    <Panel>
      <Text kind="heading">Whole system</Text>
      {field(
        "maxAccounts",
        "Accounts",
        `${inUse.accounts} now. Lowering it only stops new ones.`
      )}
      {field(
        "maxRunsPerDayOverall",
        "Runs of everyone in 24 hours",
        `${inUse.runsToday} started, without the ones of admins`
      )}
      <Text kind="heading" style={{ marginTop: 8 }}>
        Each account
      </Text>
      {OF_EACH_ACCOUNT.map(([name, label]) => field(name, label))}
      <Text kind="small" tone="muted">
        Nothing is deleted when you lower a limit. Zero closes it.
      </Text>
      {change.error && <Notice>{change.error.message}</Notice>}
      <Row wrap>
        <Button
          kind="main"
          label="Save limits"
          disabled={isLike(inUse.limits)}
          busy={change.isPending}
          onPress={() => change.mutate({ limits: draft })}
        />
        <Button
          label="Use first values"
          disabled={isLike(inUse.defaults)}
          onPress={() => setDraft(inUse.defaults)}
        />
      </Row>
      {inUse.changedAt && (
        <Text kind="small" tone="muted">
          Last changed on {new Date(inUse.changedAt).toLocaleString()}
        </Text>
      )}
    </Panel>
  );
}

function People({ grants, everyone }: { grants: Grant[]; everyone: Limits }) {
  const theme = useTheme();
  const remove = useDeleteGrant();
  const [editing, setEditing] = useState<Grant | "new" | null>(null);
  const [removing, setRemoving] = useState<Grant | null>(null);
  return (
    <Panel>
      <Text kind="heading">People with more</Text>
      <Text tone="muted">
        They can create an account even when there is no room, and can have
        limits of their own.
      </Text>
      {grants.map((grant) => (
        <Row
          key={grant.id}
          wrap
          style={{
            borderTopWidth: 1,
            borderColor: theme.line,
            paddingTop: 12,
          }}
        >
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 200 }}>
            <Text kind="strong">{grant.email}</Text>
            <Text kind="small" tone="muted">
              {describe(grant)}
            </Text>
          </View>
          <Button
            iconOnly
            icon="edit-2"
            label={`Change ${grant.email}`}
            onPress={() => setEditing(grant)}
          />
          <Button
            iconOnly
            icon="trash-2"
            label={`Remove ${grant.email}`}
            onPress={() => setRemoving(grant)}
          />
        </Row>
      ))}
      <Row>
        <Button
          icon="user-plus"
          label="Add person"
          onPress={() => setEditing("new")}
        />
      </Row>
      {editing && (
        <PersonSheet
          grant={editing === "new" ? null : editing}
          everyone={everyone}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmSheet
        title={`Remove ${removing?.email ?? "person"}?`}
        message={
          remove.error?.message ??
          "They go back to the limits of everyone. Their account and what they saved stay."
        }
        action="Remove person"
        open={!!removing}
        busy={remove.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={() =>
          remove.mutate(
            { id: removing!.id },
            { onSuccess: () => setRemoving(null) }
          )
        }
      />
    </Panel>
  );
}

function PersonSheet({
  grant,
  everyone,
  onClose,
}: {
  grant: Grant | null;
  everyone: Limits;
  onClose: () => void;
}) {
  const save = useSaveGrant();
  const [email, setEmail] = useState(grant?.email ?? "");
  const [own, setOwn] = useState<OwnLimits>({
    maxScenarios: grant?.maxScenarios ?? null,
    maxSavedRuns: grant?.maxSavedRuns ?? null,
    maxRunsPerDay: grant?.maxRunsPerDay ?? null,
    maxRunsAtOnce: grant?.maxRunsAtOnce ?? null,
  });
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return (
    <Sheet
      open
      title={grant ? grant.email : "Add person"}
      onClose={onClose}
      footer={
        <Button
          kind="main"
          label="Save person"
          disabled={!valid}
          busy={save.isPending}
          onPress={() =>
            save.mutate(
              { grant: { email: email.trim(), ...own } },
              { onSuccess: onClose }
            )
          }
        />
      }
    >
      {!grant && (
        <Field
          label="Email"
          hint="The one they use, or will use, to log in"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
      )}
      {OF_EACH_ACCOUNT.map(([name, label]) => {
        const value = own[name];
        return (
          <View key={name} style={{ gap: 8 }}>
            <Toggle
              label={label}
              hint={
                value === null
                  ? `Like everyone, ${everyone[name]}`
                  : "A limit of their own"
              }
              value={value !== null}
              onChange={(on) =>
                setOwn({ ...own, [name]: on ? everyone[name] * 2 || 1 : null })
              }
            />
            {value !== null && (
              <NumberField
                label={`${label} of this person`}
                value={value}
                onChange={(next) => setOwn({ ...own, [name]: next })}
                max={HIGHEST}
              />
            )}
          </View>
        );
      })}
      {save.error && <Notice>{save.error.message}</Notice>}
    </Sheet>
  );
}

function describe(grant: Grant): string {
  const own = OF_EACH_ACCOUNT.filter(([name]) => grant[name] !== null).map(
    ([name, label]) => `${label.toLowerCase()} ${grant[name]}`
  );
  return own.length ? own.join(", ") : "Guaranteed account, limits of everyone";
}
