import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  Button,
  Choice,
  Icon,
  Label,
  NumberField,
  Row,
  Select,
  Text,
} from "../ui";
import {
  SERVER_MODELS,
  ServerModel,
  addServer,
  addUser,
  isWalking,
} from "@/lib/scenario/edit";
import {
  Item,
  Point,
  Scenario,
  itemsOf,
  samePoint,
} from "@/lib/scenario/types";
import { useTheme } from "@/lib/theme";

interface PlacePanelProps {
  /** False when what is around it has the title */
  showsTitle: boolean;
  scenario: Scenario;
  at: Point;
  onChange: (scenario: Scenario) => void;
  onOpen: (type: string, id: number) => void;
}

/** What is in a place, and what can be added to it. */
export function PlacePanel({
  showsTitle,
  scenario,
  at,
  onChange,
  onOpen,
}: PlacePanelProps) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState<"server" | "user">("user");
  const [model, setModel] = useState<ServerModel>("E5430");
  const [cpu, setCpu] = useState(2);
  const [memory, setMemory] = useState(2048);
  const [sla, setSla] = useState(40);
  const here = (type: string) =>
    itemsOf(scenario, type).filter((item) =>
      samePoint(item.attributes.coordinates, at)
    );
  const servers = here("EdgeServer");
  const users = here("User");

  return (
    <>
      {showsTitle && (
        <Label kind="heading" tip="place">
          {t("editor.place", { at: at.join(", ") })}
        </Label>
      )}
      {!servers.length && !users.length && (
        <Text tone="muted">{t("place.nothing")}</Text>
      )}
      {servers.map((server) => (
        <ItemRow
          key={server.attributes.id}
          title={t("place.server", { id: server.attributes.id })}
          detail={`${server.attributes.cpu} CPU, ${server.attributes.memory} MB`}
          onPress={() => onOpen("EdgeServer", server.attributes.id)}
        />
      ))}
      {users.map((user: Item) => (
        <ItemRow
          key={user.attributes.id}
          title={t("place.user", { id: user.attributes.id })}
          detail={
            isWalking(user) ? t("place.startsHere") : t("place.staysHere")
          }
          onPress={() => onOpen("User", user.attributes.id)}
        />
      ))}
      <Choice<"server" | "user">
        label={t("place.addHere")}
        value={adding}
        onChange={setAdding}
        options={[
          { value: "user", label: t("place.aUser") },
          { value: "server", label: t("place.aServer") },
        ]}
      />
      {adding === "server" ? (
        <>
          <Select
            label={t("place.model")}
            tip="server"
            value={model}
            onChange={setModel}
            options={(
              Object.entries(SERVER_MODELS) as [
                ServerModel,
                (typeof SERVER_MODELS)[ServerModel],
              ][]
            )
              // The cloud is far from every place, so it can't be in one
              .filter(([value]) => value !== "CLOUD")
              .map(([value, spec]) => ({
                value,
                label: `${value}: ${spec.cpu} CPU, ${spec.memory} MB`,
              }))}
          />
          <Button
            icon="plus"
            label={t("place.addServer")}
            onPress={() => onChange(addServer(scenario, at, model))}
          />
        </>
      ) : (
        <>
          <NumberField
            label={t("place.cpuNeeds")}
            tip="service"
            value={cpu}
            onChange={setCpu}
            min={1}
            max={64}
          />
          <NumberField
            label={t("place.memoryNeeds")}
            tip="memory"
            value={memory}
            onChange={setMemory}
            min={128}
            max={65536}
            step={128}
          />
          <NumberField
            label={t("place.accepts")}
            tip="acceptedDelay"
            value={sla}
            onChange={setSla}
            min={1}
            max={5000}
          />
          <Button
            icon="user-plus"
            label={t("place.addUser")}
            onPress={() =>
              onChange(addUser(scenario, { at, cpu, memory, sla }))
            }
          />
        </>
      )}
    </>
  );
}

export function ItemRow({
  title,
  detail,
  onPress,
}: {
  title: string;
  detail?: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: 38, borderBottomWidth: 1, borderColor: theme.line }}
    >
      <Row style={{ flex: 1 }}>
        <View style={{ flex: 1, paddingVertical: 3 }}>
          <Text kind="strong">{title}</Text>
          {detail && (
            <Text kind="small" tone="muted" numberOfLines={1}>
              {detail}
            </Text>
          )}
        </View>
        <Icon name="edit-2" size={16} color={theme.muted} />
      </Row>
    </Pressable>
  );
}
