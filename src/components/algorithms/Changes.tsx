import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CodeDiff } from "@/components/code/CodeDiff";
import { Text } from "@/components/ui";
import { countChanges } from "@/lib/algorithms/compare";
import { RADIUS, useTheme } from "@/lib/theme";

/** What is about to be saved. */
export function Changes({ before, after }: { before: string; after: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <>
      <Text tone="muted">
        {t("algorithms.changes", countChanges(before, after))}
      </Text>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.edge,
          borderRadius: RADIUS.control,
          overflow: "hidden",
        }}
      >
        <CodeDiff before={before} after={after} layout="inline" />
      </View>
    </>
  );
}
