import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";
import { Icon, Text } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import type { Problem } from "./types";

/** Below the code. A press goes to the line. */
export function ProblemList({
  problems,
  onOpen,
}: {
  problems: Problem[];
  onOpen: (problem: Problem) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <ScrollView
      accessibilityLabel={t("algorithms.problems")}
      style={{
        maxHeight: 132,
        flexGrow: 0,
        borderTopWidth: 1,
        borderColor: theme.edge,
      }}
    >
      {problems.map((problem, index) => (
        <Pressable
          key={index}
          accessibilityRole="button"
          onPress={() => onOpen(problem)}
          style={({ pressed }) => ({
            flexDirection: "row",
            gap: 8,
            paddingVertical: 5,
            paddingHorizontal: 12,
            backgroundColor: pressed ? theme.ground : "transparent",
          })}
        >
          <Icon
            name={problem.severity === "error" ? "x-circle" : "alert-triangle"}
            size={14}
            color={
              problem.severity === "error" ? theme.danger : theme.highlight
            }
          />
          <Text style={{ flex: 1 }}>{problem.message}</Text>
          <Text kind="small" tone="muted">
            {[problem.rule, `${problem.line}:${problem.column}`]
              .filter(Boolean)
              .join("  ")}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
