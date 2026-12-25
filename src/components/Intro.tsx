import { useTranslation } from "react-i18next";
import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useHiddenHints, useHideHint } from "@/lib/hints";
import { RADIUS, useTheme } from "@/lib/theme";
import { Icon, Row, Text } from "./ui";

/** What a page is for. Once closed it is gone for this person, until the guide brings it back. */
export function Intro({ id, children }: { id: string; children: ReactNode }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const hidden = useHiddenHints();
  const hideHint = useHideHint();
  if (!hidden || hidden.has(id)) return null;
  return (
    <Row
      gap={10}
      style={{
        alignItems: "flex-start",
        padding: 12,
        borderRadius: RADIUS.control,
        backgroundColor: theme.accentSoft,
      }}
    >
      <View style={{ paddingTop: 2 }}>
        <Icon name="info" color={theme.accent} />
      </View>
      <Text style={{ flex: 1 }}>{children}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("common.gotIt")}
        hitSlop={12}
        onPress={() => hideHint(id)}
      >
        <Icon name="x" />
      </Pressable>
    </Row>
  );
}
