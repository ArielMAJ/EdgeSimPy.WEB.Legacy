import { router } from "expo-router";
import { Pressable, View } from "react-native";
import type { CreditChange } from "@/lib/api";
import { useUsage } from "@/lib/data";
import { counted } from "@/lib/format";
import { useTheme } from "@/lib/theme";
import { Icon, Row, Text, Tip } from "./ui";

export const credits = (amount: number) => counted(amount, "credit");

/** Always in sight, so nobody finds out only when they end. */
export function CreditsLeft() {
  const theme = useTheme();
  const left = useUsage().data?.credits;
  // Admins don't use them
  if (left === undefined || left === null) return null;
  return (
    <Row gap={5}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${credits(left)} left. See your account.`}
        hitSlop={8}
        onPress={() => router.navigate("/account")}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 10,
          minHeight: 28,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: left === 0 ? theme.late : theme.line,
          backgroundColor: theme.surface,
        }}
      >
        <Icon
          name="zap"
          size={14}
          color={left === 0 ? theme.late : theme.onTime}
        />
        <Text kind="strong">{credits(left)}</Text>
      </Pressable>
      <Tip about="credits" />
    </Row>
  );
}

const REASONS: Record<CreditChange["reason"], string> = {
  welcome: "First credits",
  gift: "Given by an admin",
  run: "Simulation",
  refund: "Simulation that couldn't start",
};

export function CreditHistory({ changes }: { changes: CreditChange[] }) {
  const theme = useTheme();
  if (!changes.length) return <Text tone="muted">Nothing yet.</Text>;
  return (
    <View>
      {changes.map(({ id, amount, reason, createdAt }) => (
        <Row
          key={id}
          style={{
            minHeight: 30,
            borderTopWidth: 1,
            borderColor: theme.line,
          }}
        >
          <Text style={{ flex: 1 }} numberOfLines={1}>
            {reason === "gift" && amount < 0
              ? "Taken back by an admin"
              : REASONS[reason]}
          </Text>
          <Text kind="small" tone="muted">
            {new Date(createdAt).toLocaleDateString()}
          </Text>
          <Text kind="strong" style={{ width: 52, textAlign: "right" }}>
            {amount > 0 ? `+${amount}` : amount}
          </Text>
        </Row>
      ))}
    </View>
  );
}
