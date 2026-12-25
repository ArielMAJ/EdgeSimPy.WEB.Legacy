import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Choice,
  Label,
  Notice,
  NumberField,
  Panel,
  Row,
  Text,
  Toggle,
} from "../ui";
import { Reveal } from "../motion";
import type { ScenarioSettings } from "@/lib/scenario/build";
import { PARTS, type Part, canShuffle } from "@/lib/scenario/shuffle";
import type { Scenario } from "@/lib/scenario/types";

const GAP = 10;

/**
 * Draws a city at random from a few answers, or draws only a part of it again. What it
 * does is always said before it is done, and can be undone.
 */
export function RandomPanel({
  scenario,
  settings,
  isDrawn,
  onSettings,
  onDraw,
  onShuffle,
}: {
  scenario: Scenario;
  settings: ScenarioSettings;
  /** Nothing was changed by hand since it was drawn, so nothing can be lost */
  isDrawn: boolean;
  onSettings: (settings: ScenarioSettings) => void;
  /** All of it */
  onDraw: () => void;
  onShuffle: (part: Part) => void;
}) {
  const { t } = useTranslation();
  const [asked, setAsked] = useState(false);
  const set =
    <K extends keyof ScenarioSettings>(key: K) =>
    (value: ScenarioSettings[K]) => {
      setAsked(true);
      onSettings({ ...settings, [key]: value });
    };
  const places = settings.columns * settings.rows;
  const draw = () => {
    setAsked(false);
    onDraw();
  };

  return (
    <>
      <Panel>
        <Label kind="heading">{t("random.title")}</Label>
        <Text tone="muted">{t("random.text")}</Text>
        <Row wrap>
          <Button
            kind="main"
            icon="shuffle"
            label={t("random.all")}
            onPress={draw}
          />
        </Row>
        <Reveal open={!isDrawn} gap={GAP}>
          <Notice tone="muted">{t("random.replaces")}</Notice>
        </Reveal>
        <Label kind="strong">{t("random.only")}</Label>
        <Row wrap>
          {PARTS.map((part) => (
            <Button
              key={part}
              icon="shuffle"
              label={t(`random.parts.${part}`)}
              disabled={!canShuffle(scenario, part)}
              onPress={() => onShuffle(part)}
            />
          ))}
        </Row>
      </Panel>
      <Panel>
        <Label kind="heading">{t("random.answers")}</Label>
        <Text tone="muted">
          {isDrawn ? t("random.asYouChange") : t("random.whenYouPress")}
        </Text>
        <Reveal open={asked && !isDrawn} gap={GAP}>
          <Row wrap>
            <Button
              kind="main"
              icon="shuffle"
              label={t("random.drawThis")}
              onPress={draw}
            />
          </Row>
        </Reveal>
        <NumberField
          label={t("setup.across")}
          tip="place"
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
        <Reveal open={settings.cloud} gap={GAP}>
          <NumberField
            label={t("setup.cloudDelay")}
            tip="delay"
            value={settings.cloudDelay}
            onChange={set("cloudDelay")}
            min={10}
            max={1000}
            step={10}
          />
        </Reveal>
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
        <Reveal open={settings.walking > 0} gap={GAP}>
          <NumberField
            label={t("setup.pause")}
            tip="pause"
            value={settings.pause}
            onChange={set("pause")}
            min={1}
            max={200}
          />
        </Reveal>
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
          tip={{ title: t("setup.tolerance"), text: t("setup.toleranceTip") }}
          value={settings.tolerance}
          onChange={set("tolerance")}
          options={[
            { value: "strict", label: t("setup.low") },
            { value: "mixed", label: t("setup.medium") },
            { value: "relaxed", label: t("setup.high") },
          ]}
        />
      </Panel>
    </>
  );
}
