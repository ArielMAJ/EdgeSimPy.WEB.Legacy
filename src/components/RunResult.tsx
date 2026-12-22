import { View } from "react-native";
import { Icon, Row, Text } from "./ui";
import type { RunInfo, RunSummary } from "@/lib/api";
import { useTheme } from "@/lib/theme";

const STATUS: Record<RunInfo["status"], string> = {
  created: "Not started",
  queued: "Waiting for its turn",
  running: "Running",
  succeeded: "Finished",
  failed: "Failed",
};

export const percent = (part: number, total: number) =>
  total ? `${Math.round((1000 * part) / total) / 10}%` : "none";

export function RunStatusText({ run }: { run: RunInfo }) {
  if (run.status === "failed") {
    return (
      <Row gap={6}>
        <Icon name="alert-triangle" size={16} />
        <Text kind="strong">{STATUS.failed}</Text>
      </Row>
    );
  }
  return <Text tone="muted">{STATUS[run.status]}</Text>;
}

/** All the requests of a run, split by how they ended. */
export function OutcomeBar({ summary }: { summary: RunSummary }) {
  const theme = useTheme();
  const onTime = summary.answeredRequests - summary.lateRequests;
  const parts = [
    { label: "on time", amount: onTime, color: theme.onTime },
    { label: "late", amount: summary.lateRequests, color: theme.late },
    { label: "waiting", amount: summary.waitingRequests, color: theme.line },
  ];
  return (
    <View style={{ gap: 4 }}>
      <View aria-hidden style={{ flexDirection: "row", height: 12, gap: 2 }}>
        {parts
          .filter((part) => part.amount > 0)
          .map((part) => (
            <View
              key={part.label}
              style={{
                flex: part.amount,
                backgroundColor: part.color,
                borderRadius: 2,
              }}
            />
          ))}
      </View>
      <Text kind="small">
        {parts
          .map(
            (part) => `${percent(part.amount, summary.requests)} ${part.label}`
          )
          .join(", ")}
      </Text>
    </View>
  );
}
