import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Icon, Row, Text } from "./ui";
import type { RunInfo, RunSummary } from "@/lib/api";
import { number } from "@/lib/format";
import { useTheme } from "@/lib/theme";

export const percent = (part: number, total: number) =>
  total ? `${number(Math.round((1000 * part) / total) / 10)}%` : "0%";

export function RunStatusText({ run }: { run: RunInfo }) {
  const { t } = useTranslation();
  if (run.status === "failed") {
    return (
      <Row gap={6}>
        <Icon name="alert-triangle" size={16} />
        <Text kind="strong">{t("runs.status.failed")}</Text>
      </Row>
    );
  }
  return <Text tone="muted">{t(`runs.status.${run.status}`)}</Text>;
}

/** The number that says the most about a run: how many answers were on time. */
export function OnTime({ summary }: { summary: RunSummary }) {
  const { t } = useTranslation();
  const onTime = summary.answeredRequests - summary.lateRequests;
  const share = Math.round((100 * onTime) / Math.max(1, summary.requests));
  return (
    <Text
      kind="title"
      accessibilityLabel={t("runs.onTimeShare", { share: `${share}%` })}
    >
      {share}%
    </Text>
  );
}

/** All the requests of a run, split by how they ended. */
export function OutcomeBar({
  summary,
  short,
}: {
  summary: RunSummary;
  /** Only the colours, next to `OnTime` */
  short?: boolean;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const onTime = summary.answeredRequests - summary.lateRequests;
  const parts = [
    { label: "runs.onTimeShare", amount: onTime, color: theme.onTime },
    {
      label: "runs.lateShare",
      amount: summary.lateRequests,
      color: theme.late,
    },
    {
      label: "runs.waitingShare",
      amount: summary.waitingRequests,
      color: theme.line,
    },
  ] as const;
  return (
    <View style={{ gap: 4 }}>
      <View
        aria-hidden
        style={{ flexDirection: "row", height: short ? 6 : 8, gap: 2 }}
      >
        {parts
          .filter((part) => part.amount > 0)
          .map((part) => (
            <View
              key={part.label}
              style={{
                flex: part.amount,
                backgroundColor: part.color,
                borderRadius: 4,
              }}
            />
          ))}
      </View>
      {!short && (
        <Text kind="small" tone="muted">
          {parts
            .map((part) =>
              t(part.label, {
                share: percent(part.amount, summary.requests),
              })
            )
            .join(", ")}
        </Text>
      )}
    </View>
  );
}
