import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import type { CreditChange } from "@/lib/api";
import { useUsage } from "@/lib/data";
import { counted, fullDate } from "@/lib/format";
import { RADIUS, useTheme } from "@/lib/theme";
import { NIGHT } from "./auth/LiveCity";
import { softPress } from "./motion";
import { Icon, Row, Text } from "./ui";

export const credits = (amount: number) => counted(amount, "credit");

/** Always in sight, so nobody finds out only when they end. */
export function CreditsLeft({ night }: { night?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const left = useUsage().data?.credits;
  // Admins don't use them
  if (left === undefined || left === null) return null;
  const ended = night ? NIGHT.late : theme.late;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t("credits.left", { count: left })}
      hitSlop={6}
      onPress={() =>
        router.navigate({ pathname: "/account", params: { see: "credits" } })
      }
      style={(state) => {
        // Only the web has it
        const { hovered } = state as { hovered?: boolean };
        const active = hovered || state.pressed;
        return [
          {
            flexDirection: "row",
            alignItems: "center",
            gap: night ? 12 : 6,
            paddingHorizontal: night ? 12 : 10,
            minHeight: night ? 40 : 34,
            borderRadius: RADIUS.control,
            borderWidth: 1,
            borderColor:
              left === 0 ? ended : night ? "transparent" : theme.line,
            backgroundColor: night
              ? active
                ? NIGHT.raised
                : NIGHT.cell
              : active
                ? theme.sunken
                : theme.surface,
            transform: [{ scale: state.pressed ? 0.97 : 1 }],
          },
          softPress,
        ];
      }}
    >
      <Icon
        name="zap"
        size={night ? 18 : 14}
        color={left === 0 ? ended : night ? NIGHT.onTime : theme.onTime}
      />
      <Text
        kind="strong"
        style={{
          flex: night ? 1 : undefined,
          color: night ? NIGHT.text : theme.ink,
        }}
      >
        {credits(left)}
      </Text>
      {/* On a phone there is only room for the credits */}
      {night && <Icon name="chevron-right" size={16} color={NIGHT.quiet} />}
    </Pressable>
  );
}

export function CreditHistory({ changes }: { changes: CreditChange[] }) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (!changes.length) return <Text tone="muted">{t("credits.nothing")}</Text>;
  return (
    <View>
      {changes.map(({ id, amount, reason, createdAt }) => (
        <Row
          key={id}
          style={{
            minHeight: 38,
            borderTopWidth: 1,
            borderColor: theme.edge,
          }}
        >
          <Text style={{ flex: 1 }} numberOfLines={1}>
            {reason === "gift" && amount < 0
              ? t("credits.takenBack")
              : t(`credits.${reason}`)}
          </Text>
          <Text kind="small" tone="muted">
            {fullDate(createdAt)}
          </Text>
          <Text kind="strong" style={{ width: 52, textAlign: "right" }}>
            {amount > 0 ? `+${amount}` : amount}
          </Text>
        </Row>
      ))}
    </View>
  );
}
