import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Row, Text } from "./ui";
import { Theme, useTheme } from "@/lib/theme";
import type { Outcome } from "@/lib/trace";

export const outcomeFill = (theme: Theme, outcome: Outcome) =>
  outcome === "onTime"
    ? theme.onTime
    : outcome === "late"
      ? theme.late
      : "transparent";

export function OutcomeDot({ outcome }: { outcome: Outcome }) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 10,
        height: 10,
        borderRadius: 6,
        borderWidth: outcome === "waiting" || outcome === "idle" ? 2 : 0,
        borderColor: outcome === "idle" ? theme.line : theme.waiting,
        backgroundColor: outcomeFill(theme, outcome),
      }}
    />
  );
}

export function OutcomeLegend() {
  const { t } = useTranslation();
  return (
    <Row wrap gap={12}>
      {(["onTime", "late", "waiting"] as const).map((outcome) => (
        <Row key={outcome} gap={6}>
          <OutcomeDot outcome={outcome} />
          <Text kind="small">{t(`outcome.${outcome}`)}</Text>
        </Row>
      ))}
    </Row>
  );
}
