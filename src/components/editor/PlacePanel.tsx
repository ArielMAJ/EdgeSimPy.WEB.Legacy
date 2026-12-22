import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  Button,
  Choice,
  Icon,
  Label,
  NumberField,
  Panel,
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
  scenario: Scenario;
  at: Point;
  onChange: (scenario: Scenario) => void;
  onOpen: (type: string, id: number) => void;
}

/** What is in a place, and what can be added to it. */
export function PlacePanel({
  scenario,
  at,
  onChange,
  onOpen,
}: PlacePanelProps) {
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
    <Panel>
      <Label kind="heading" tip="place">
        Place {at.join(", ")}
      </Label>
      {!servers.length && !users.length && (
        <Text tone="muted">Nothing here yet.</Text>
      )}
      {servers.map((server) => (
        <ItemRow
          key={server.attributes.id}
          title={`Server ${server.attributes.id}`}
          detail={`${server.attributes.cpu} CPU, ${server.attributes.memory} MB`}
          onPress={() => onOpen("EdgeServer", server.attributes.id)}
        />
      ))}
      {users.map((user: Item) => (
        <ItemRow
          key={user.attributes.id}
          title={`User ${user.attributes.id}`}
          detail={isWalking(user) ? "Starts here and walks" : "Stays here"}
          onPress={() => onOpen("User", user.attributes.id)}
        />
      ))}
      <Choice<"server" | "user">
        label="Add here"
        value={adding}
        onChange={setAdding}
        options={[
          { value: "user", label: "A user" },
          { value: "server", label: "A server" },
        ]}
      />
      {adding === "server" ? (
        <>
          <Select
            label="Server model"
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
            label="Add server"
            onPress={() => onChange(addServer(scenario, at, model))}
          />
        </>
      ) : (
        <>
          <NumberField
            label="CPU their service needs"
            tip="service"
            value={cpu}
            onChange={setCpu}
            min={1}
            max={64}
          />
          <NumberField
            label="Memory it needs (MB)"
            tip="memory"
            value={memory}
            onChange={setMemory}
            min={128}
            max={65536}
            step={128}
          />
          <NumberField
            label="Delay they accept (ms)"
            tip="acceptedDelay"
            value={sla}
            onChange={setSla}
            min={1}
            max={5000}
          />
          <Button
            icon="user-plus"
            label="Add user"
            onPress={() =>
              onChange(addUser(scenario, { at, cpu, memory, sla }))
            }
          />
        </>
      )}
    </Panel>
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
