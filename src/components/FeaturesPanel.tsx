import { useDeferredValue, useState } from "react";
import { Pressable, View } from "react-native";
import type { Feature, FeatureRules, Rollout } from "@/lib/api";
import {
  useChangeFeature,
  useFeatureChanges,
  useFeatures,
  usePeople,
} from "@/lib/data";
import { rulesOf, whoHas } from "@/lib/features";
import { Reveal } from "./motion";
import { useTheme } from "@/lib/theme";
import {
  Button,
  Choice,
  Fetched,
  Field,
  Icon,
  Label,
  Notice,
  NumberField,
  Panel,
  Row,
  Sheet,
  Text,
  Toggle,
} from "./ui";

/** Where admins turn features on and off, and choose who has them. */
export function FeaturesPanel() {
  const theme = useTheme();
  const features = useFeatures();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const open = features.data?.find(({ key }) => key === openKey);
  return (
    <Panel>
      <Label
        kind="heading"
        tip={{
          title: "Features",
          text: "Parts of the system that you can turn on and off, for everyone or for some people first. A change reaches everyone in less than a minute, without a new deploy.",
        }}
      >
        Features
      </Label>
      <Fetched query={features} loading="Loading the features">
        {(all) => (
          <View>
            {all.map((feature) => (
              <Pressable
                key={feature.key}
                accessibilityRole="button"
                accessibilityLabel={`Change ${feature.name}`}
                onPress={() => setOpenKey(feature.key)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  paddingVertical: 10,
                  borderTopWidth: 1,
                  borderColor: theme.edge,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text kind="strong">{feature.name}</Text>
                  <Text kind="small" tone="muted">
                    {whoHas(feature)}
                  </Text>
                </View>
                <Icon name="chevron-right" color={theme.muted} />
              </Pressable>
            ))}
          </View>
        )}
      </Fetched>
      {open && (
        <FeatureSheet
          key={open.key}
          feature={open}
          onClose={() => setOpenKey(null)}
        />
      )}
    </Panel>
  );
}

const ROLLOUTS: { value: Rollout; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "percentage", label: "A percentage" },
  { value: "users", label: "Chosen people" },
];

function FeatureSheet({
  feature,
  onClose,
}: {
  feature: Feature;
  onClose: () => void;
}) {
  const saved = rulesOf(feature);
  const [rules, setRules] = useState(saved);
  const change = useChangeFeature();
  const set = (next: Partial<FeatureRules>) => setRules({ ...rules, ...next });
  return (
    <Sheet
      open
      title={feature.name}
      onClose={onClose}
      footer={
        <>
          {change.error && <Notice>{change.error.message}</Notice>}
          <Row style={{ justifyContent: "flex-end" }}>
            <Text tone="muted" kind="small" style={{ flex: 1 }}>
              {whoHas(rules)}
            </Text>
            <Button
              kind="main"
              label="Save"
              disabled={JSON.stringify(rules) === JSON.stringify(saved)}
              busy={change.isPending}
              onPress={() =>
                change.mutate(
                  { key: feature.key, rules },
                  { onSuccess: onClose }
                )
              }
            />
          </Row>
        </>
      }
    >
      <Text tone="muted">{feature.description}</Text>
      <Toggle
        label="Turned on"
        hint="Turning it off is for everyone, and keeps what you chose below"
        value={rules.isOn}
        onChange={(isOn) => set({ isOn })}
      />
      <Choice
        label="Who has it"
        tip={{
          title: "Who has it",
          text: "A usual way to release something is to choose a few people first, then 5, 25 and 50 percent while everything goes well, and then everyone.",
        }}
        options={ROLLOUTS}
        value={rules.rollout}
        onChange={(rollout) => set({ rollout })}
      />
      <Reveal open={rules.rollout === "percentage"} gap={12}>
        <NumberField
          label="Percentage of the people"
          tip={{
            title: "Percentage of the people",
            text: "The same people always have it. A higher percentage adds others and takes it from nobody.",
          }}
          value={rules.percentage}
          onChange={(percentage) => set({ percentage })}
          max={100}
          step={5}
        />
      </Reveal>
      <Reveal open={rules.rollout !== "everyone"} gap={12}>
        <PeopleList
          label="Always have it"
          emails={rules.people}
          others={rules.excludedPeople}
          onChange={(people) => set({ people })}
        />
      </Reveal>
      <PeopleList
        label="Never have it"
        emails={rules.excludedPeople}
        // The ones of the other list may be hidden, and are kept for later
        others={rules.people}
        onChange={(excludedPeople) => set({ excludedPeople })}
      />
      <History feature={feature} />
    </Sheet>
  );
}

const SUGGESTIONS = 4;

/** Emails, added by looking for an account or by writing one that has none yet. */
function PeopleList({
  label,
  emails,
  others,
  onChange,
}: {
  label: string;
  emails: string[];
  others: string[];
  onChange: (emails: string[]) => void;
}) {
  const theme = useTheme();
  const [text, setText] = useState("");
  const typed = text.trim().toLowerCase();
  const people = usePeople(useDeferredValue(typed), !!typed);
  const taken = [...emails, ...others];
  const found = typed
    ? (people.data?.pages.flat() ?? [])
        .filter(({ email }) => email && !taken.includes(email))
        .slice(0, SUGGESTIONS)
    : [];
  const add = (email: string) => {
    onChange([...emails, email].sort());
    setText("");
  };
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed);
  return (
    <View style={{ gap: 6 }}>
      <Row style={{ alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}>
          <Field
            label={label}
            placeholder="Name or email"
            autoCapitalize="none"
            autoCorrect={false}
            value={text}
            onChangeText={setText}
          />
        </View>
        {isEmail && !taken.includes(typed) && (
          <Button icon="plus" label="Add" onPress={() => add(typed)} />
        )}
      </Row>
      {isEmail && others.includes(typed) && (
        <Text kind="small" tone="muted">
          This person is in the other list.
        </Text>
      )}
      {found.map(({ id, name, email }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={`Add ${email}`}
          onPress={() => add(email)}
          style={{ paddingVertical: 4, paddingHorizontal: 10 }}
        >
          <Text numberOfLines={1}>
            {name} ({email})
          </Text>
        </Pressable>
      ))}
      {emails.map((email) => (
        <Row
          key={email}
          style={{ borderTopWidth: 1, borderColor: theme.edge, paddingTop: 4 }}
        >
          <Text style={{ flex: 1 }} numberOfLines={1}>
            {email}
          </Text>
          <Button
            iconOnly
            icon="x"
            label={`Remove ${email}`}
            onPress={() => onChange(emails.filter((other) => other !== email))}
          />
        </Row>
      ))}
    </View>
  );
}

function History({ feature }: { feature: Feature }) {
  const changes = useFeatureChanges(feature.key);
  return (
    <>
      <Text kind="heading">Last changes</Text>
      <Fetched query={changes} loading="Loading the changes">
        {(all) =>
          all.length ? (
            <View style={{ gap: 4 }}>
              {all.slice(0, 5).map((change) => (
                <Text key={change.changedAt} kind="small">
                  {whoHas(change)}, by {change.changedBy} on{" "}
                  {new Date(change.changedAt!).toLocaleString()}
                </Text>
              ))}
            </View>
          ) : (
            <Text tone="muted">It was never turned on.</Text>
          )
        }
      </Fetched>
    </>
  );
}
