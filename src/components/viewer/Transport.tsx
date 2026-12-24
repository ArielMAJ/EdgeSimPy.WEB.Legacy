import { useTranslation } from "react-i18next";
import { useState } from "react";
import { View } from "react-native";
import { Button, Row, Text, Tip } from "../ui";
import { useIsWide, useTheme } from "@/lib/theme";
import { Player, SPEEDS } from "./usePlayer";

interface TransportProps {
  player: Player;
  step: number;
  lastStep: number;
  /** Indexes worth stopping at */
  notable: number[];
}

export function Transport({ player, step, lastStep, notable }: TransportProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const wide = useIsWide();
  const previous = notable.findLast((index) => index < player.index);
  const next = notable.find((index) => index > player.index);
  const speedIndex = SPEEDS.indexOf(player.speed);
  return (
    <View
      style={{
        backgroundColor: theme.surface,
        borderTopWidth: 1,
        borderColor: theme.line,
        paddingHorizontal: 12,
        paddingVertical: 6,
        gap: 2,
      }}
    >
      <Track player={player} notable={notable} />
      <Row gap={6} style={{ justifyContent: "space-between" }}>
        <Row gap={6}>
          <Button
            kind="main"
            iconOnly={!wide}
            icon={player.playing ? "pause" : "play"}
            label={player.playing ? t("viewer.pause") : t("viewer.play")}
            onPress={player.togglePlay}
          />
          <Button
            iconOnly
            icon="skip-back"
            label={t("viewer.previousChange")}
            disabled={previous === undefined}
            onPress={() => player.goTo(previous!)}
          />
          <Button
            iconOnly
            icon="chevron-left"
            label={t("viewer.previousStep")}
            disabled={player.index === 0}
            onPress={() => player.goTo(player.index - 1)}
          />
          <Button
            iconOnly
            icon="chevron-right"
            label={t("viewer.nextStep")}
            disabled={player.index === player.last}
            onPress={() => player.goTo(player.index + 1)}
          />
          <Button
            iconOnly
            icon="skip-forward"
            label={t("viewer.nextChange")}
            disabled={next === undefined}
            onPress={() => player.goTo(next!)}
          />
          <Tip about="changes" />
        </Row>
        {wide && (
          <Text kind="small" tone="muted">
            {t("viewer.keys")}
          </Text>
        )}
        <Row gap={10}>
          {wide && (
            <Button
              label={t("viewer.speed", { count: player.speed })}
              onPress={() =>
                player.setSpeed(SPEEDS[(speedIndex + 1) % SPEEDS.length])
              }
            />
          )}
          <Text kind="strong" style={{ textAlign: "right" }}>
            {wide
              ? t("viewer.stepOf", { step, last: lastStep })
              : t("common.amountOf", { used: step, total: lastStep })}
          </Text>
        </Row>
      </Row>
    </View>
  );
}

function Track({ player, notable }: { player: Player; notable: number[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const position = (index: number) =>
    `${(100 * index) / Math.max(1, player.last)}%` as const;
  const follow = (x: number) => {
    if (width) player.goTo((x / width) * player.last);
  };
  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={t("viewer.step")}
      accessibilityValue={{ min: 0, max: player.last, now: player.index }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) =>
        player.goTo(
          player.index + (nativeEvent.actionName === "increment" ? 1 : -1)
        )
      }
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => follow(event.nativeEvent.locationX)}
      onResponderMove={(event) => follow(event.nativeEvent.locationX)}
      style={{ height: 26, justifyContent: "center" }}
    >
      {/* Children ignore touches, so positions are always relative to the track */}
      <View pointerEvents="none">
        <View
          style={{ height: 6, borderRadius: 3, backgroundColor: theme.line }}
        >
          <View
            style={{
              width: position(player.index),
              height: 6,
              borderRadius: 3,
              backgroundColor: theme.ink,
            }}
          />
        </View>
        {notable.map((index) => (
          <View
            key={index}
            style={{
              position: "absolute",
              left: position(index),
              top: 10,
              width: 2,
              height: 5,
              marginLeft: -1,
              backgroundColor: theme.muted,
            }}
          />
        ))}
        <View
          style={{
            position: "absolute",
            left: position(player.index),
            top: -6,
            marginLeft: -9,
            width: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: theme.ink,
            borderWidth: 3,
            borderColor: theme.surface,
          }}
        />
      </View>
    </View>
  );
}
