import { useTranslation } from "react-i18next";
import { ReactNode, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { OutcomeDot } from "../Legend";
import { Button, Field, Label, Row, Text } from "../ui";
import { TermName } from "@/lib/glossary";
import { useTheme } from "@/lib/theme";
import {
  Frame,
  Selection,
  Trace,
  TraceEvent,
  describeEvent,
  outcomeOf,
} from "@/lib/trace";

interface InspectorProps {
  trace: Trace;
  frame: Frame;
  selection: Selection | null;
  onSelect: (selection: Selection | null) => void;
  onStep: (index: number) => void;
}

/** Details of what is selected or, with nothing selected, of the step. */
export function Inspector(props: InspectorProps) {
  const { t } = useTranslation();
  const { selection, onSelect } = props;
  if (!selection) return <StepDetails {...props} />;
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Label kind="heading" tip={selection.kind}>
          {t(`inspector.${selection.kind}`, { id: selection.id })}
        </Label>
        <Button
          iconOnly
          icon="x"
          label={t("inspector.stop")}
          onPress={() => onSelect(null)}
        />
      </Row>
      {selection.kind === "server" && (
        <ServerDetails {...props} id={selection.id} />
      )}
      {selection.kind === "service" && (
        <ServiceDetails {...props} id={selection.id} />
      )}
      {selection.kind === "user" && (
        <UserDetails {...props} id={selection.id} />
      )}
    </View>
  );
}

type DetailsProps = InspectorProps & { id: number };

function StepDetails({ frame, onSelect }: InspectorProps) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 6 }}>
      <Label kind="heading" tip="step">
        {t("inspector.whatHappened", { step: frame.step })}
      </Label>
      {frame.events.length ? (
        <EventList
          events={frame.events}
          onPress={(event) => onSelect({ kind: "service", id: event.service })}
        />
      ) : (
        <Text>{t("inspector.nothing")}</Text>
      )}
      <Text kind="small" tone="muted">
        {t("inspector.tap")}
      </Text>
    </View>
  );
}

function ServerDetails({ trace, frame, id, onSelect }: DetailsProps) {
  const { t } = useTranslation();
  const position = trace.entities.servers.findIndex((s) => s.id === id);
  const server = trace.entities.servers[position];
  const [cpu, memory, , power] = frame.servers[position];
  const hosted = trace.entities.services.filter(
    (_, index) => frame.services[index][1] === id
  );
  const coming = trace.entities.services.filter(
    (_, index) => frame.services[index][2] === id
  );
  return (
    <>
      <Text tone="muted">
        {t("inspector.using", { name: server.name, power: Math.round(power) })}
      </Text>
      <Usage label="CPU" used={cpu} total={server.cpu} />
      <Usage
        label={t("inspector.memory")}
        tip="memory"
        used={memory}
        total={server.memory}
      />
      <Chips
        title={t("inspector.running", { count: hosted.length })}
        ids={hosted.map((service) => service.id)}
        onPress={(service) => onSelect({ kind: "service", id: service })}
      />
      {coming.length > 0 && (
        <Chips
          title={t("inspector.coming")}
          ids={coming.map((service) => service.id)}
          onPress={(service) => onSelect({ kind: "service", id: service })}
        />
      )}
    </>
  );
}

function ServiceDetails({ trace, frame, id, onSelect, onStep }: DetailsProps) {
  const { t } = useTranslation();
  const position = trace.entities.services.findIndex((s) => s.id === id);
  const service = trace.entities.services[position];
  const [status, server, target] = frame.services[position];
  const sentence = {
    unplaced: t("inspector.unplaced"),
    hosted: t("inspector.hosted", { server }),
    placing: t("inspector.placing", { target }),
    moving: t("inspector.moving", { server, target }),
  }[status];
  const history = trace.frames.flatMap((f, index) =>
    f.events
      .filter((event) => event.service === id)
      .map((event) => ({ event, index, step: f.step }))
  );
  return (
    <>
      <Text>{sentence}</Text>
      <Text tone="muted">
        {t("inspector.needs", {
          name: service.name,
          cpu: service.cpu,
          memory: service.memory,
        })}
      </Text>
      {server !== null && (
        <Chips
          title={t("inspector.serverTitle")}
          ids={[server]}
          onPress={(item) => onSelect({ kind: "server", id: item })}
        />
      )}
      <Chips
        title={t("inspector.usedBy")}
        ids={service.users}
        onPress={(user) => onSelect({ kind: "user", id: user })}
      />
      <Text kind="strong">{t("inspector.history")}</Text>
      {history.length === 0 && (
        <Text tone="muted">{t("inspector.neverPlaced")}</Text>
      )}
      <ScrollView nestedScrollEnabled style={{ maxHeight: 200 }}>
        {history.map(({ event, index, step }, position) => (
          <LinkRow key={position} onPress={() => onStep(index)}>
            <Text kind="small">
              {t("inspector.stepEvent", { step, event: describeEvent(event) })}
            </Text>
          </LinkRow>
        ))}
      </ScrollView>
    </>
  );
}

function UserDetails({ trace, frame, id, onSelect }: DetailsProps) {
  const { t } = useTranslation();
  const position = trace.entities.users.findIndex((u) => u.id === id);
  const user = trace.entities.users[position];
  const { at, requests } = frame.users[position];
  const services = trace.entities.services.filter((service) =>
    service.users.includes(id)
  );
  return (
    <>
      <Text tone="muted">{t("inspector.atPlace", { at: at.join(", ") })}</Text>
      {requests.length === 0 && <Text>{t("inspector.notUsing")}</Text>}
      {requests.map((request) => {
        const [app, delay, , path] = request;
        const limit = user.slas[app];
        return (
          <View key={app} style={{ gap: 6 }}>
            <Row>
              <OutcomeDot outcome={outcomeOf([request])} />
              <Text kind="strong">
                {t("inspector.application", {
                  outcome: t(`outcome.${outcomeOf([request])}`),
                  app,
                })}
              </Text>
            </Row>
            {delay === null ? (
              <Text>{t("inspector.notReady")}</Text>
            ) : (
              <>
                <Usage
                  label={t("inspector.delayUpTo")}
                  tip="acceptedDelay"
                  used={delay}
                  total={limit}
                />
                <Text kind="small" tone="muted">
                  {path.length < 2
                    ? t("inspector.samePlace")
                    : t("inspector.crosses", { count: path.length - 1 })}
                </Text>
              </>
            )}
          </View>
        );
      })}
      <Chips
        title={t("inspector.itsServices")}
        ids={services.map((service) => service.id)}
        onPress={(service) => onSelect({ kind: "service", id: service })}
      />
    </>
  );
}

function Usage({
  label,
  tip,
  used,
  total,
}: {
  label: string;
  tip?: TermName;
  used: number;
  total: number;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const over = used > total;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Label kind="small" tip={tip}>
          {label}
        </Label>
        <Text kind="small">
          {over
            ? t("inspector.overLimit", { used, total })
            : t("common.amountOf", { used, total })}
        </Text>
      </Row>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.line }}>
        <View
          style={{
            height: 8,
            borderRadius: 4,
            width: `${Math.min(100, (100 * used) / (total || 1))}%`,
            backgroundColor: over ? theme.late : theme.onTime,
          }}
        />
      </View>
    </View>
  );
}

function Chips({
  title,
  ids,
  onPress,
}: {
  title: string;
  ids: number[];
  onPress: (id: number) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text kind="strong">{title}</Text>
      <Row wrap gap={6}>
        {ids.map((id) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={t("inspector.follow", { id })}
            onPress={() => onPress(id)}
            style={{
              minWidth: 34,
              minHeight: 30,
              paddingHorizontal: 8,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 4,
              borderWidth: 1,
              borderColor: theme.line,
              backgroundColor: theme.sunken,
            }}
          >
            <Text kind="strong">{id}</Text>
          </Pressable>
        ))}
      </Row>
    </View>
  );
}

function LinkRow({
  children,
  onPress,
}: {
  children: ReactNode;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        minHeight: 28,
        justifyContent: "center",
        borderBottomWidth: 1,
        borderColor: theme.line,
      }}
    >
      {children}
    </Pressable>
  );
}

function EventList({
  events,
  onPress,
}: {
  events: TraceEvent[];
  onPress: (event: TraceEvent) => void;
}) {
  return (
    <ScrollView nestedScrollEnabled style={{ maxHeight: 260 }}>
      {events.map((event, index) => (
        <LinkRow key={index} onPress={() => onPress(event)}>
          <Text kind="small">{describeEvent(event)}</Text>
        </LinkRow>
      ))}
    </ScrollView>
  );
}

const IDLE_AGENT = /^\[Agent \d+\] No actions$/;

/** What the algorithm wrote while deciding, in the step on screen. */
export function Decisions({ frame }: { frame: Frame }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  // Skips headers such as "[NAME] [STEP 25]", as the step is already on screen
  const written = frame.decisions.filter(
    (line) => !/^(\[[^\]]+\] )?\[STEP \d+\]$/.test(line.trim())
  );
  const lines = written.filter((line) => !IDLE_AGENT.test(line));
  const idle = written.length - lines.length;
  const found = lines.filter((line) =>
    line.toLowerCase().includes(search.trim().toLowerCase())
  );
  return (
    <View style={{ gap: 8 }}>
      <Field
        label={t("inspector.find")}
        tip="notes"
        placeholder={t("inspector.findExample")}
        value={search}
        onChangeText={setSearch}
      />
      <ScrollView nestedScrollEnabled style={{ maxHeight: 220 }}>
        {found.map((line, index) => (
          <Text key={index} kind="small" selectable>
            {line}
          </Text>
        ))}
      </ScrollView>
      {found.length === 0 && (lines.length > 0 || idle === 0) && (
        <Text tone="muted">
          {lines.length ? t("common.notFound") : t("inspector.nothingInStep")}
        </Text>
      )}
      {idle > 0 && (
        <Text kind="small" tone="muted">
          {t("inspector.idle", { count: idle })}
        </Text>
      )}
      {frame.omittedDecisions > 0 && (
        <Text kind="small" tone="muted">
          {t("inspector.omitted", { count: frame.omittedDecisions })}
        </Text>
      )}
    </View>
  );
}
