import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
            {t("setup.city")}
          </Label>
          <NumberField
            label={t("setup.across")}
            value={settings.columns}
            onChange={set("columns")}
            min={1}
            max={10}
          />
          <NumberField
            label={t("setup.down")}
            value={settings.rows}
            onChange={set("rows")}
            min={1}
            max={10}
          />
          <NumberField
            label={t("setup.servers")}
            tip="server"
            hint={t("setup.upTo", { places })}
            value={Math.min(settings.servers, places)}
            onChange={set("servers")}
            min={1}
            max={places}
          />
          <Toggle
            label={t("setup.hasCloud")}
            tip="cloud"
            value={settings.cloud}
            onChange={set("cloud")}
          />
          {settings.cloud && (
            <NumberField
              label={t("setup.cloudDelay")}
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
            {t("setup.users")}
          </Label>
          <NumberField
            label={t("setup.users")}
            tip="service"
            hint={t("setup.ownService")}
            value={settings.users}
            onChange={set("users")}
            min={1}
            max={300}
          />
          <Choice
            label={t("setup.walking")}
            tip="walking"
            value={settings.walking}
            onChange={set("walking")}
            options={[
              { value: 0, label: t("setup.nobody") },
              { value: 0.5, label: t("setup.half") },
              { value: 1, label: t("setup.all") },
            ]}
          />
          {settings.walking > 0 && (
            <NumberField
              label={t("setup.pause")}
              tip="pause"
              value={settings.pause}
              onChange={set("pause")}
              min={1}
              max={200}
            />
          )}
          <Choice
            label={t("setup.serviceSize")}
            tip="serviceSize"
            value={settings.serviceSize}
            onChange={set("serviceSize")}
            options={[
              { value: "light", label: t("setup.light") },
              { value: "mixed", label: t("setup.mixed") },
              { value: "heavy", label: t("setup.heavy") },
            ]}
          />
          <Choice
            label={t("setup.tolerance")}
            tip={{
              title: t("setup.tolerance"),
              text: t("setup.toleranceTip"),
            }}
            value={settings.tolerance}
            onChange={set("tolerance")}
            options={[
              { value: "strict", label: t("setup.low") },
              { value: "mixed", label: t("setup.medium") },
              { value: "relaxed", label: t("setup.high") },
            ]}
          />
        </Panel>
      </View>
      <View style={{ flex: wide ? 1 : undefined, gap: 12, minWidth: 0 }}>
        <Panel>
          <Row wrap style={{ justifyContent: "space-between" }}>
            <Label kind="heading" tip="mapHelp">
              {t("setup.yourCity")}
            </Label>
            <Row>
              <Button
                icon="shuffle"
                label={t("setup.mixItUp")}
                onPress={() => set("seed")(settings.seed + 1)}
              />
              <Button
                kind="main"
                label={t("setup.use")}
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
