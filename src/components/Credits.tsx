import { router } from "expo-router";
import { Pressable, View } from "react-native";
import type { CreditChange } from "@/lib/api";
import { useUsage } from "@/lib/data";
import { counted } from "@/lib/format";
import { useTheme } from "@/lib/theme";
import { NIGHT } from "./auth/LiveCity";
import { Icon, Row, Text, Tip } from "./ui";

export const credits = (amount: number) => counted(amount, "credit");

/** Always in sight, so nobody finds out only when they end. */
export function CreditsLeft({ night }: { night?: boolean }) {
  const theme = useTheme();
  const left = useUsage().data?.credits;
  // Admins don't use them
  if (left === undefined || left === null) return null;
  const color = night ? NIGHT.text : theme.ink;
  const ended = night ? NIGHT.late : theme.late;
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
          minHeight: 32,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: left === 0 ? ended : night ? NIGHT.cell : theme.line,
          backgroundColor: night ? "transparent" : theme.surface,
        }}
      >
        <Icon
          name="zap"
          size={14}
          color={left === 0 ? ended : night ? NIGHT.onTime : theme.onTime}
        />
        <Text kind="strong" style={{ color }}>
          {credits(left)}
        </Text>
      </Pressable>
      {/* On a phone there is only room for the credits */}
      {night && <Tip about="credits" color={NIGHT.quiet} />}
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
            minHeight: 38,
            borderTopWidth: 1,
            borderColor: theme.edge,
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
