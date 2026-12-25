import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { useDeferredValue, useState } from "react";
import { Pressable, View } from "react-native";
import type { Feature, FeatureRules, Rollout } from "@/lib/api";
import {
  useChangeFeature,
  useFeatureChanges,
  useFeatures,
  usePeople,
} from "@/lib/data";
import { dateAndTime } from "@/lib/format";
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
  NumberField,
  Panel,
  Row,
  Sheet,
  Text,
  Toggle,
} from "./ui";
import { Failed } from "@/components/Toasts";

/** Where admins turn features on and off, and choose who has them. */
export function FeaturesPanel() {
  const { t } = useTranslation();
  const theme = useTheme();
  const features = useFeatures();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const open = features.data?.find(({ key }) => key === openKey);
  return (
    <Panel>
      <Label
        kind="heading"
        tip={{
          title: t("features.title"),
          text: t("features.tip"),
        }}
      >
        {t("features.title")}
      </Label>
      <Fetched query={features} loading={t("features.loading")}>
        {(all) => (
          <View>
            {all.map((feature) => (
              <Pressable
                key={feature.key}
                accessibilityRole="button"
                accessibilityLabel={t("features.change", {
                  name: nameOf(feature),
                })}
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
                  <Text kind="strong">{nameOf(feature)}</Text>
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

/** The server says it in English, also for a feature that isn't translated yet */
const nameOf = ({ key, name }: Feature): string =>
  i18n.t(`features.names.${key as "emails"}`, { defaultValue: name });

const ROLLOUTS = [
  ["everyone", "features.everyone"],
  ["percentage", "features.percentage"],
  ["users", "features.chosen"],
] as const;

function FeatureSheet({
  feature,
  onClose,
}: {
  feature: Feature;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const saved = rulesOf(feature);
  const [rules, setRules] = useState(saved);
  const change = useChangeFeature();
  const set = (next: Partial<FeatureRules>) => setRules({ ...rules, ...next });
  return (
    <Sheet
      open
      title={nameOf(feature)}
      onClose={onClose}
      footer={
        <>
          <Failed error={change.error} />
          <Row style={{ justifyContent: "flex-end" }}>
            <Text tone="muted" kind="small" style={{ flex: 1 }}>
              {whoHas(rules)}
            </Text>
            <Button
              kind="main"
              label={t("common.save")}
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
      <Text tone="muted">
        {t(`features.descriptions.${feature.key as "emails"}`, {
          defaultValue: feature.description,
        })}
      </Text>
      <Toggle
        label={t("features.turnedOn")}
        hint={t("features.turnedOnHint")}
        value={rules.isOn}
        onChange={(isOn) => set({ isOn })}
      />
      <Choice<Rollout>
        label={t("features.whoHasIt")}
        tip={{
          title: t("features.whoHasIt"),
          text: t("features.whoHasItTip"),
        }}
        options={ROLLOUTS.map(([value, label]) => ({
          value,
          label: t(label),
        }))}
        value={rules.rollout}
        onChange={(rollout) => set({ rollout })}
      />
      <Reveal open={rules.rollout === "percentage"} gap={12}>
        <NumberField
          label={t("features.share")}
          tip={{
            title: t("features.share"),
            text: t("features.shareTip"),
          }}
          value={rules.percentage}
          onChange={(percentage) => set({ percentage })}
          max={100}
          step={5}
        />
      </Reveal>
      <Reveal open={rules.rollout !== "everyone"} gap={12}>
        <PeopleList
          label={t("features.always")}
          emails={rules.people}
          others={rules.excludedPeople}
          onChange={(people) => set({ people })}
        />
      </Reveal>
      <PeopleList
        label={t("features.never")}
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
  const { t } = useTranslation();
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
            placeholder={t("features.nameOrEmail")}
            autoCapitalize="none"
            autoCorrect={false}
            value={text}
            onChangeText={setText}
          />
        </View>
        {isEmail && !taken.includes(typed) && (
          <Button
            icon="plus"
            label={t("common.add")}
            onPress={() => add(typed)}
          />
        )}
      </Row>
      {isEmail && others.includes(typed) && (
        <Text kind="small" tone="muted">
          {t("features.inOther")}
        </Text>
      )}
      {found.map(({ id, name, email }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={t("features.addOne", { email })}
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
            label={t("admin.removeOne", { email })}
            onPress={() => onChange(emails.filter((other) => other !== email))}
          />
        </Row>
      ))}
    </View>
  );
}

function History({ feature }: { feature: Feature }) {
  const { t } = useTranslation();
  const changes = useFeatureChanges(feature.key);
  return (
    <>
      <Text kind="heading">{t("features.lastChanges")}</Text>
      <Fetched query={changes} loading={t("features.loadingChanges")}>
        {(all) =>
          all.length ? (
            <View style={{ gap: 4 }}>
              {all.slice(0, 5).map((change) => (
                <Text key={change.changedAt} kind="small">
                  {t("features.changeText", {
                    what: whoHas(change),
                    who: change.changedBy,
                    date: dateAndTime(change.changedAt!),
                  })}
                </Text>
              ))}
            </View>
          ) : (
            <Text tone="muted">{t("features.neverChanged")}</Text>
          )
        }
      </Fetched>
    </>
  );
}
