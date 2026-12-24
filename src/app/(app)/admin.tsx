import { useDeferredValue, useState } from "react";
import { Pressable, View } from "react-native";
import { CreditHistory, credits } from "@/components/Credits";
import {
  Avatar,
  Button,
  Choice,
  ConfirmSheet,
  Fetched,
  Field,
  Icon,
  Label,
  Notice,
  NumberField,
  Panel,
  Row,
  Screen,
  Sheet,
  Text,
  Toggle,
} from "@/components/ui";
import { FeaturesPanel } from "@/components/FeaturesPanel";
import type { Grant, Limits, LimitsInUse, OwnLimits, Person } from "@/lib/api";
import {
  useAdmin,
  useChangeLimits,
  useCreditHistory,
  useCurrentUser,
  useDeleteGrant,
  useGiveCredits,
  usePeople,
  useSaveGrant,
} from "@/lib/data";
import { counted } from "@/lib/format";
import type { TermName } from "@/lib/glossary";
import { useIsWide, useTheme } from "@/lib/theme";

const HIGHEST = 1_000_000;

const OF_EACH_ACCOUNT: [keyof OwnLimits, string, TermName][] = [
  ["maxScenarios", "Saved scenarios", "savedScenarios"],
  ["maxSavedRuns", "Saved simulations", "savedSimulations"],
  ["maxRunsAtOnce", "Simulations at the same time", "atOnce"],
];

export default function Admin() {
  const user = useCurrentUser();
  return (
    <Screen title="Admin">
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

type Section = "people" | "limits" | "features";

function Everything() {
  const admin = useAdmin();
  const wide = useIsWide();
  // On a computer everything fits
  const [section, setSection] = useState<Section>("people");
  return (
    <Fetched query={admin} loading="Loading the limits">
      {({ limits, grants }) => {
        const people = (
          <>
            <People grants={grants} everyone={limits.limits} />
            <Invites grants={grants} />
          </>
        );
        // Starts again from what was saved, also by another admin
        const form = (
          <LimitsForm key={JSON.stringify(limits.limits)} inUse={limits} />
        );
        if (wide) {
          return (
            <Row gap={14} style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 3, gap: 14 }}>{people}</View>
              <View style={{ flex: 2, gap: 14 }}>
                {form}
                <FeaturesPanel />
              </View>
            </Row>
          );
        }
        return (
          <>
            <Choice<Section>
              options={[
                { value: "people", label: "People" },
                { value: "limits", label: "Limits" },
                { value: "features", label: "Features" },
              ]}
              value={section}
              onChange={setSection}
            />
            {section === "people" && people}
            {section === "limits" && form}
            {section === "features" && <FeaturesPanel />}
          </>
        );
      }}
    </Fetched>
  );
}

function People({ grants, everyone }: { grants: Grant[]; everyone: Limits }) {
  const theme = useTheme();
  const wide = useIsWide();
  const [text, setText] = useState("");
  const search = useDeferredValue(text.trim());
  const people = usePeople(search);
  const found = people.data?.pages.flat();
  const [openId, setOpenId] = useState<string | null>(null);
  // By id, to show what changed while it is open
  const open = found?.find(({ id }) => id === openId);
  return (
    <Panel>
      <Label
        kind="heading"
        tip={{
          title: "People",
          text: "Everyone with an account here. Open a person to give credits or limits of their own. Names and emails appear once people log in.",
        }}
      >
        People
      </Label>
      <Field
        label="Search"
        placeholder="Name, email or account number"
        autoCapitalize="none"
        autoCorrect={false}
        value={text}
        onChangeText={setText}
      />
      {people.error && <Notice>{people.error.message}</Notice>}
      {found?.length === 0 && (
        <Text tone="muted">
          {search
            ? "Nobody with this name, email or number has an account here."
            : "Nobody has an account yet."}
        </Text>
      )}
      <View>
        {found?.map((person) => (
          <Pressable
            key={person.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${person.name || person.id}`}
            onPress={() => setOpenId(person.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingVertical: 9,
              borderTopWidth: 1,
              borderColor: theme.edge,
            }}
          >
            <Avatar name={person.name} />
            <View style={{ flex: 1 }}>
              <Text kind="strong" numberOfLines={1}>
                {nameOf(person)}
              </Text>
              <Text kind="small" tone="muted" numberOfLines={1}>
                {person.email || "Didn't log in recently"}
              </Text>
            </View>
            {wide && (
              <Text kind="small" tone="muted">
                {counted(person.runsStarted, "simulation")},{" "}
                {counted(person.scenarios, "scenario")}
              </Text>
            )}
            <Text kind="strong" tone={person.credits ? "ink" : "late"}>
              {credits(person.credits)}
            </Text>
            <Icon name="chevron-right" color={theme.muted} />
          </Pressable>
        ))}
      </View>
      {people.hasNextPage && (
        <Button
          label="Show more"
          busy={people.isFetchingNextPage}
          onPress={() => people.fetchNextPage()}
        />
      )}
      {open && (
        <PersonSheet
          key={open.id}
          person={open}
          grant={grants.find(({ email }) => email === open.email)}
          everyone={everyone}
          onClose={() => setOpenId(null)}
        />
      )}
    </Panel>
  );
}

const nameOf = ({ name, id }: Person) => name || `Account ${id}`;

function PersonSheet({
  person,
  grant,
  everyone,
  onClose,
}: {
  person: Person;
  grant?: Grant;
  everyone: Limits;
  onClose: () => void;
}) {
  const history = useCreditHistory(person.id);
  const give = useGiveCredits();
  const [amount, setAmount] = useState(10);
  const change = (value: number) =>
    give.mutate({ personId: person.id, amount: value });
  return (
    <Sheet open title={nameOf(person)} onClose={onClose}>
      <Text tone="muted">
        {person.email && `${person.email}, `}account number {person.id}. Joined
        on {new Date(person.joinedAt).toLocaleDateString()},{" "}
        {counted(person.runsStarted, "simulation")} started, {person.savedRuns}{" "}
        saved, {counted(person.scenarios, "scenario")}.
      </Text>
      <Row style={{ justifyContent: "space-between" }}>
        <Label kind="heading" tip="credits">
          Credits
        </Label>
        <Text kind="title">{person.credits}</Text>
      </Row>
      <NumberField
        label="Amount"
        value={amount}
        onChange={setAmount}
        min={1}
        max={HIGHEST}
      />
      <Row wrap>
        <Button
          kind="main"
          icon="plus"
          label={`Give ${credits(amount)}`}
          busy={give.isPending}
          onPress={() => change(amount)}
        />
        <Button
          icon="minus"
          label={`Take ${amount} back`}
          disabled={give.isPending || amount > person.credits}
          onPress={() => change(-amount)}
        />
      </Row>
      {give.error && <Notice>{give.error.message}</Notice>}
      <Fetched query={history} loading="Loading the history">
        {(changes) => <CreditHistory changes={changes.slice(0, 5)} />}
      </Fetched>
      <Text kind="heading">Limits of their own</Text>
      {person.email ? (
        <OwnLimitsForm
          key={grant?.id}
          email={person.email}
          grant={grant}
          everyone={everyone}
        />
      ) : (
        <Text tone="muted">
          You can change them after this person logs in again.
        </Text>
      )}
    </Sheet>
  );
}

function OwnLimitsForm({
  email,
  grant,
  everyone,
}: {
  email: string;
  grant?: Grant;
  everyone: Limits;
}) {
  const save = useSaveGrant();
  const saved: OwnLimits = {
    maxScenarios: grant?.maxScenarios ?? null,
    maxSavedRuns: grant?.maxSavedRuns ?? null,
    maxRunsAtOnce: grant?.maxRunsAtOnce ?? null,
  };
  const [own, setOwn] = useState(saved);
  return (
    <>
      <View>
        {OF_EACH_ACCOUNT.map(([name, label, tip]) => {
          const value = own[name];
          return (
            <View key={name}>
              <Toggle
                label={label}
                tip={tip}
                hint={
                  value === null
                    ? `Like everyone, ${everyone[name]}`
                    : undefined
                }
                value={value !== null}
                onChange={(on) =>
                  setOwn({
                    ...own,
                    [name]: on ? everyone[name] * 2 || 1 : null,
                  })
                }
              />
              {value !== null && (
                <NumberField
                  label="Can have"
                  value={value}
                  onChange={(next) => setOwn({ ...own, [name]: next })}
                  max={HIGHEST}
                />
              )}
            </View>
          );
        })}
      </View>
      {save.error && <Notice>{save.error.message}</Notice>}
      <Row>
        <Button
          label="Save limits"
          disabled={JSON.stringify(own) === JSON.stringify(saved)}
          busy={save.isPending}
          onPress={() => save.mutate({ grant: { email, ...own } })}
        />
      </Row>
    </>
  );
}

function Invites({ grants }: { grants: Grant[] }) {
  const theme = useTheme();
  const invite = useSaveGrant();
  const remove = useDeleteGrant();
  const [email, setEmail] = useState("");
  const [removing, setRemoving] = useState<Grant | null>(null);
  const address = email.trim().toLowerCase();
  const known = grants.some((grant) => grant.email === address);
  return (
    <Panel>
      <Label kind="heading" tip="invite">
        Guaranteed accounts
      </Label>
      <Row style={{ alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Email to invite"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>
        <Button
          icon="user-plus"
          label="Invite"
          disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || known}
          busy={invite.isPending}
          onPress={() =>
            invite.mutate(
              {
                grant: {
                  email: address,
                  maxScenarios: null,
                  maxSavedRuns: null,
                  maxRunsAtOnce: null,
                },
              },
              { onSuccess: () => setEmail("") }
            )
          }
        />
      </Row>
      {known && <Text tone="muted">This person already has one.</Text>}
      {invite.error && <Notice>{invite.error.message}</Notice>}
      {grants.length > 0 && (
        <View>
          {grants.map((grant) => (
            <Row
              key={grant.id}
              style={{
                borderTopWidth: 1,
                borderColor: theme.edge,
                paddingVertical: 4,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1}>{grant.email}</Text>
                <Text kind="small" tone="muted">
                  {describe(grant)}
                </Text>
              </View>
              <Button
                iconOnly
                icon="trash-2"
                label={`Remove ${grant.email}`}
                onPress={() => setRemoving(grant)}
              />
            </Row>
          ))}
        </View>
      )}
      <ConfirmSheet
        title={`Remove ${removing?.email ?? "person"}?`}
        message={
          remove.error?.message ??
          "They go back to the limits of everyone, and lose the guaranteed place if they have no account yet. Their account, credits and what they saved stay."
        }
        action="Remove"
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

function describe(grant: Grant): string {
  const own = OF_EACH_ACCOUNT.filter(([name]) => grant[name] !== null).map(
    ([name, label]) => `${label.toLowerCase()} ${grant[name]}`
  );
  return own.length ? own.join(", ") : "Limits of everyone";
}

function LimitsForm({ inUse }: { inUse: LimitsInUse }) {
  const [draft, setDraft] = useState(inUse.limits);
  const change = useChangeLimits();
  const names = Object.keys(draft) as (keyof Limits)[];
  const isLike = (other: Limits) =>
    names.every((name) => draft[name] === other[name]);
  const field = (
    name: keyof Limits,
    label: string,
    tip: TermName,
    hint?: string
  ) => (
    <NumberField
      key={name}
      label={label}
      tip={tip}
      hint={hint}
      value={draft[name]}
      onChange={(value) => setDraft({ ...draft, [name]: value })}
      max={HIGHEST}
    />
  );
  return (
    <Panel>
      <Label
        kind="heading"
        tip={{
          title: "Limits",
          text: "They apply at once, without a new deploy. Nothing that people already saved is deleted when you lower one, and zero closes it. Admins have no limits.",
        }}
      >
        Limits of the system
      </Label>
      {field(
        "maxAccounts",
        "Accounts",
        "systemAccounts",
        `${inUse.accounts} now`
      )}
      {field(
        "maxRunsPerDayOverall",
        "Simulations of everyone in 24 hours",
        "systemSimulations",
        `${inUse.runsToday} started`
      )}
      <Text kind="heading">Limits of each account</Text>
      {field("startingCredits", "First credits", "startingCredits")}
      {OF_EACH_ACCOUNT.map(([name, label, tip]) => field(name, label, tip))}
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
          label="Use the original ones"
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
