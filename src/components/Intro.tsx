import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { hideHint, useHiddenHints } from "@/lib/hints";
import { useTheme } from "@/lib/theme";
import { Icon, Row, Text } from "./ui";

/** What a page is for. It goes away for good once closed; the guide brings it back. */
export function Intro({ id, children }: { id: string; children: ReactNode }) {
  const theme = useTheme();
  const hidden = useHiddenHints();
  if (!hidden || hidden.has(id)) return null;
  return (
    <Row
      gap={10}
      style={{
        alignItems: "flex-start",
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: theme.onTime,
        backgroundColor: theme.surface,
      }}
    >
      <View style={{ paddingTop: 2 }}>
        <Icon name="info" color={theme.onTime} />
      </View>
      <Text style={{ flex: 1 }}>{children}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Got it, hide this"
        hitSlop={12}
        onPress={() => hideHint(id)}
      >
        <Icon name="x" />
      </Pressable>
    </Row>
  );
}
