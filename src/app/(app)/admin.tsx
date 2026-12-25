import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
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
} from "@/components/ui";
import { FeaturesPanel } from "@/components/FeaturesPanel";
import { RequestsPanel } from "@/components/RequestsPanel";
import type { Grant, Limits, LimitsInUse, OwnLimits, Person } from "@/lib/api";
import {
  useAdmin,
  useChangeLimits,
  useCreditHistory,
  useCurrentUser,
  useDeleteGrant,
  useGiveCredits,
  usePeople,
  usePublicationRequests,
  useSaveGrant,
} from "@/lib/data";
import { counted, dateAndTime, fullDate } from "@/lib/format";
import type { TermName } from "@/lib/glossary";
import { useIsWide, useTheme } from "@/lib/theme";

const HIGHEST = 1_000_000;

type OwnLimitLabel =
  | "account.savedScenarios"
  | "account.savedAlgorithms"
  | "account.savedSimulations"
  | "admin.atOnce";

const OF_EACH_ACCOUNT: [keyof OwnLimits, OwnLimitLabel, TermName][] = [
  ["maxScenarios", "account.savedScenarios", "savedScenarios"],
  ["maxAlgorithms", "account.savedAlgorithms", "savedAlgorithms"],
  ["maxSavedRuns", "account.savedSimulations", "savedSimulations"],
  ["maxRunsAtOnce", "admin.atOnce", "atOnce"],
];

/** Empty is the same as everyone, also when that changes */
const NONE: OwnLimits = {
  maxScenarios: null,
  maxAlgorithms: null,
  maxSavedRuns: null,
  maxRunsAtOnce: null,
};

export default function Admin() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  return (
    <Screen title={t("nav.admin")}>
      <Fetched query={user} loading={t("admin.checking")}>
        {({ isAdmin }) =>
          isAdmin ? (
            <Everything />
          ) : (
            <Panel>
              <Text>{t("admin.onlyAdmins")}</Text>
            </Panel>
          )
        }
      </Fetched>
    </Screen>
  );
}

type Section = "requests" | "people" | "limits" | "features";

function Everything() {
  const { t } = useTranslation();
  const admin = useAdmin();
  const wide = useIsWide();
  // On a computer everything fits
  const [chosen, setSection] = useState<Section>();
  const waiting = usePublicationRequests(true).data?.length ?? 0;
  // The emails about them open this page
  const section = chosen ?? (waiting ? "requests" : "people");
  return (
    <Fetched query={admin} loading={t("admin.loading")}>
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
              <View style={{ flex: 3, gap: 14 }}>
                {!!waiting && <RequestsPanel />}
                {people}
              </View>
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
                { value: "requests", label: t("requests.short") },
                { value: "people", label: t("admin.people") },
                { value: "limits", label: t("admin.limits") },
                { value: "features", label: t("features.title") },
              ]}
              value={section}
              onChange={setSection}
            />
            {section === "requests" && <RequestsPanel />}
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
  const { t } = useTranslation();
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
          title: t("admin.people"),
          text: t("admin.peopleTip"),
        }}
      >
        {t("admin.people")}
      </Label>
      <Field
        label={t("common.search")}
        placeholder={t("admin.searchHint")}
        autoCapitalize="none"
        autoCorrect={false}
        value={text}
        onChangeText={setText}
      />
      {people.error && <Notice>{people.error.message}</Notice>}
      {found?.length === 0 && (
        <Text tone="muted">
          {search ? t("admin.nobodyFound") : t("admin.nobodyYet")}
        </Text>
      )}
      <View>
        {found?.map((person) => (
          <Pressable
            key={person.id}
            accessibilityRole="button"
            accessibilityLabel={t("admin.openPerson", {
              name: nameOf(person),
            })}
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
                {person.email || t("admin.notRecently")}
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
          label={t("common.showMore")}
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

const nameOf = ({ name }: Person) => name || i18n.t("admin.nameless");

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
  const { t } = useTranslation();
  const history = useCreditHistory(person.id);
  const give = useGiveCredits();
  const [amount, setAmount] = useState(10);
  const change = (value: number) =>
    give.mutate({ personId: person.id, amount: value });
  return (
    <Sheet open title={nameOf(person)} onClose={onClose}>
      <Text tone="muted">
        {t("admin.personText", {
          who: person.email || t("admin.notRecently"),
          date: fullDate(person.joinedAt),
          simulations: counted(person.runsStarted, "simulation"),
          saved: person.savedRuns,
          scenarios: counted(person.scenarios, "scenario"),
        })}
      </Text>
      <Row style={{ justifyContent: "space-between" }}>
        <Label kind="heading" tip="credits">
          {t("credits.title")}
        </Label>
        <Text kind="title">{person.credits}</Text>
      </Row>
      <NumberField
        label={t("admin.amount")}
        value={amount}
        onChange={setAmount}
        min={1}
        max={HIGHEST}
      />
      <Row wrap>
        <Button
          kind="main"
          icon="plus"
          label={t("admin.give", { credits: credits(amount) })}
          busy={give.isPending}
          onPress={() => change(amount)}
        />
        <Button
          icon="minus"
          label={t("admin.takeBack", { amount })}
          disabled={give.isPending || amount > person.credits}
          onPress={() => change(-amount)}
        />
      </Row>
      {give.error && <Notice>{give.error.message}</Notice>}
      <Fetched query={history} loading={t("admin.loadingHistory")}>
        {(changes) => <CreditHistory changes={changes.slice(0, 5)} />}
      </Fetched>
      <Label
        kind="heading"
        tip={{ title: t("admin.ownLimits"), text: t("admin.ownLimitsTip") }}
      >
        {t("admin.ownLimits")}
      </Label>
      {person.email ? (
        <OwnLimitsForm
          key={grant?.id}
          email={person.email}
          grant={grant}
          everyone={everyone}
        />
      ) : (
        <Text tone="muted">{t("admin.afterLogin")}</Text>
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
  const { t } = useTranslation();
  const save = useSaveGrant();
  const erase = useDeleteGrant();
  const saved = Object.fromEntries(
    OF_EACH_ACCOUNT.map(([name]) => [name, grant?.[name] ?? null])
  ) as unknown as OwnLimits;
  const [own, setOwn] = useState(saved);
  const error = save.error ?? erase.error;
  const hasOwn = (limits: OwnLimits) =>
    OF_EACH_ACCOUNT.some(([name]) => limits[name] !== null);
  return (
    <>
      {OF_EACH_ACCOUNT.map(([name, label, tip]) => {
        const isOwn = own[name] !== null;
        return (
          <Row key={name} gap={6}>
            <View style={{ flex: 1 }}>
              <NumberField
                label={t(label)}
                tip={tip}
                hint={
                  isOwn
                    ? t("admin.own", { amount: everyone[name] })
                    : t("admin.likeEveryone")
                }
                value={own[name] ?? everyone[name]}
                onChange={(value) => setOwn({ ...own, [name]: value })}
                max={HIGHEST}
              />
            </View>
            <Button
              iconOnly
              icon="rotate-ccw"
              label={t("admin.restoreOne", { limit: t(label).toLowerCase() })}
              disabled={!isOwn}
              onPress={() => setOwn({ ...own, [name]: null })}
            />
          </Row>
        );
      })}
      {error && <Notice>{error.message}</Notice>}
      <Row wrap>
        <Button
          kind="main"
          label={t("admin.saveLimits")}
          disabled={OF_EACH_ACCOUNT.every(
            ([name]) => own[name] === saved[name]
          )}
          busy={save.isPending || erase.isPending}
          onPress={() =>
            // Who is here already has a place, so nothing is left to keep
            grant && !hasOwn(own)
              ? erase.mutate({ id: grant.id })
              : save.mutate({ grant: { email, ...own } })
          }
        />
        <Button
          icon="rotate-ccw"
          label={t("admin.restoreAll")}
          disabled={!hasOwn(own)}
          onPress={() => setOwn(NONE)}
        />
      </Row>
    </>
  );
}

function Invites({ grants }: { grants: Grant[] }) {
  const { t } = useTranslation();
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
        {t("admin.guaranteed")}
      </Label>
      <Row style={{ alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}>
          <Field
            label={t("admin.emailToInvite")}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>
        <Button
          icon="user-plus"
          label={t("admin.invite")}
          disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || known}
          busy={invite.isPending}
          onPress={() =>
            invite.mutate(
              {
                grant: { email: address, ...NONE },
              },
              { onSuccess: () => setEmail("") }
            )
          }
        />
      </Row>
      {known && <Text tone="muted">{t("admin.alreadyHas")}</Text>}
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
                label={t("admin.removeOne", { email: grant.email })}
                onPress={() => setRemoving(grant)}
              />
            </Row>
          ))}
        </View>
      )}
      <ConfirmSheet
        title={t("admin.removeThis", { email: removing?.email })}
        message={remove.error?.message ?? t("admin.removeText")}
        action={t("common.remove")}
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
    ([name, label]) => `${i18n.t(label).toLowerCase()} ${grant[name]}`
  );
  return own.length ? own.join(", ") : i18n.t("admin.limitsOfEveryone");
}

function LimitsForm({ inUse }: { inUse: LimitsInUse }) {
  const { t } = useTranslation();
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
          title: t("admin.limits"),
          text: t("admin.limitsTip"),
        }}
      >
        {t("admin.limitsOfSystem")}
      </Label>
      {field(
        "maxAccounts",
        t("admin.accounts"),
        "systemAccounts",
        t("admin.now", { amount: inUse.accounts })
      )}
      {field(
        "maxRunsPerDayOverall",
        t("admin.everyoneDay"),
        "systemSimulations",
        t("admin.started", { amount: inUse.runsToday })
      )}
      <Text kind="heading">{t("admin.limitsOfEach")}</Text>
      {field("startingCredits", t("credits.welcome"), "startingCredits")}
      {OF_EACH_ACCOUNT.map(([name, label, tip]) => field(name, t(label), tip))}
      {change.error && <Notice>{change.error.message}</Notice>}
      <Row wrap>
        <Button
          kind="main"
          label={t("admin.saveLimits")}
          disabled={isLike(inUse.limits)}
          busy={change.isPending}
          onPress={() => change.mutate({ limits: draft })}
        />
        <Button
          label={t("admin.useOriginal")}
          disabled={isLike(inUse.defaults)}
          onPress={() => setDraft(inUse.defaults)}
        />
      </Row>
      {inUse.changedAt && (
        <Text kind="small" tone="muted">
          {t("admin.lastChanged", { date: dateAndTime(inUse.changedAt) })}
        </Text>
      )}
    </Panel>
  );
}
