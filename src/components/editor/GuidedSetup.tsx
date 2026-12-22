import { useMemo, useState } from "react";
import { View } from "react-native";
import { Button, Choice, Label, NumberField, Panel, Row, Toggle } from "../ui";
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
    <View style={{ flexDirection: wide ? "row" : "column-reverse", gap: 12 }}>
      <View style={{ width: wide ? 340 : undefined, gap: 12 }}>
        <Panel>
          <Label kind="heading" tip="place">
            City
          </Label>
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
            tip="server"
            hint={`Up to ${places}, one in each place`}
            value={Math.min(settings.servers, places)}
            onChange={set("servers")}
            min={1}
            max={places}
          />
          <Toggle
            label="Has a cloud"
            tip="cloud"
            value={settings.cloud}
            onChange={set("cloud")}
          />
          {settings.cloud && (
            <NumberField
              label="Delay to the cloud (ms)"
              tip="delay"
              value={settings.cloudDelay}
              onChange={set("cloudDelay")}
              min={10}
              max={1000}
              step={10}
            />
          )}
        </Panel>
        <Panel>
          <Label kind="heading" tip="user">
            Users
          </Label>
          <NumberField
            label="Users"
            tip="service"
            hint="Each one with their own service"
            value={settings.users}
            onChange={set("users")}
            min={1}
            max={300}
          />
          <Choice
            label="How many walk around"
            tip="walking"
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
              tip="pause"
              value={settings.pause}
              onChange={set("pause")}
              min={1}
              max={200}
            />
          )}
          <Choice
            label="Size of their services"
            tip="serviceSize"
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
            tip={{
              title: "Delay they accept",
              text: "Answers slower than this count as late. Low is 30 to 45 ms, which the cloud usually can't meet. High is enough for the cloud.",
            }}
            value={settings.tolerance}
            onChange={set("tolerance")}
            options={[
              { value: "strict", label: "Low" },
              { value: "mixed", label: "Mixed" },
              { value: "relaxed", label: "High" },
            ]}
          />
        </Panel>
      </View>
      <View style={{ flex: wide ? 1 : undefined, gap: 12, minWidth: 0 }}>
        <Panel>
          <Row wrap style={{ justifyContent: "space-between" }}>
            <Label kind="heading" tip="mapHelp">
              Your city
            </Label>
            <Row>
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
          </Row>
          <ScenarioMap scenario={scenario} height={wide ? undefined : 270} />
        </Panel>
      </View>
    </View>
  );
}
