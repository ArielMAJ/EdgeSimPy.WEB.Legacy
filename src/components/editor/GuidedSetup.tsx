import { useMemo, useState } from "react";
import { View } from "react-native";
import { Button, Choice, NumberField, Panel, Row, Text, Toggle } from "../ui";
import {
  DEFAULT_SETTINGS,
  ScenarioSettings,
  buildScenario,
} from "@/lib/scenario/build";
import type { Scenario } from "@/lib/scenario/types";
import { useIsWide } from "@/lib/theme";
import { ScenarioMap } from "./ScenarioMap";

/** Describes a city in a few questions and shows it while they are answered. */
export function GuidedSetup({
  onReady,
}: {
  onReady: (scenario: Scenario) => void;
}) {
  const wide = useIsWide();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const scenario = useMemo(() => buildScenario(settings), [settings]);
  const set =
    <K extends keyof ScenarioSettings>(key: K) =>
    (value: ScenarioSettings[K]) =>
      setSettings((current) => ({ ...current, [key]: value }));
  const places = settings.columns * settings.rows;

  return (
    <View style={{ flexDirection: wide ? "row" : "column", gap: 16 }}>
      <View style={{ width: wide ? 400 : undefined, gap: 16 }}>
        <Panel>
          <Text kind="heading">City</Text>
          <NumberField
            label="Places across"
            value={settings.columns}
            onChange={set("columns")}
            min={1}
            max={10}
          />
          <NumberField
            label="Places down"
            value={settings.rows}
            onChange={set("rows")}
            min={1}
            max={10}
          />
          <NumberField
            label="Servers"
            hint={`Each one in a different place, so up to ${places}`}
            value={Math.min(settings.servers, places)}
            onChange={set("servers")}
            min={1}
            max={places}
          />
          <Toggle
            label="Has a cloud"
            hint="Room for everything, but far away"
            value={settings.cloud}
            onChange={set("cloud")}
          />
          {settings.cloud && (
            <NumberField
              label="Delay to the cloud (ms)"
              value={settings.cloudDelay}
              onChange={set("cloudDelay")}
              min={10}
              max={1000}
              step={10}
            />
          )}
        </Panel>
        <Panel>
          <Text kind="heading">Users</Text>
          <NumberField
            label="Users"
            hint="Each one uses a service of their own"
            value={settings.users}
            onChange={set("users")}
            min={1}
            max={300}
          />
          <Choice
            label="How many walk around"
            value={settings.walking}
            onChange={set("walking")}
            options={[
              { value: 0, label: "None" },
              { value: 0.5, label: "Half" },
              { value: 1, label: "All" },
            ]}
          />
          {settings.walking > 0 && (
            <NumberField
              label="Steps they rest in each place"
              value={settings.pause}
              onChange={set("pause")}
              min={1}
              max={200}
            />
          )}
          <Choice
            label="Size of their services"
            value={settings.serviceSize}
            onChange={set("serviceSize")}
            options={[
              { value: "light", label: "Light" },
              { value: "mixed", label: "Mixed" },
              { value: "heavy", label: "Heavy" },
            ]}
          />
          <Choice
            label="Delay they accept"
            value={settings.tolerance}
            onChange={set("tolerance")}
            options={[
              { value: "strict", label: "Low" },
              { value: "mixed", label: "Mixed" },
              { value: "relaxed", label: "High" },
            ]}
          />
          {settings.cloud && (
            <Text kind="small" tone="muted">
              Low is 30 to 45 ms, which the cloud usually can&apos;t meet. High
              is enough for the cloud.
            </Text>
          )}
        </Panel>
      </View>
      <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>
        <Panel>
          <ScenarioMap scenario={scenario} />
          <Row wrap style={{ justifyContent: "space-between" }}>
            <Button
              icon="shuffle"
              label="Mix it up"
              onPress={() => set("seed")(settings.seed + 1)}
            />
            <Button
              kind="main"
              label="Use this city"
              onPress={() => onReady(scenario)}
            />
          </Row>
        </Panel>
      </View>
    </View>
  );
}
