import { ScrollView, View } from "react-native";
import { Text } from "@/components/ui";
import { compareLines } from "@/lib/algorithms/compare";
import { useTheme } from "@/lib/theme";
import type { DiffProps } from "./types";

const MARKS = { same: "  ", added: "+ ", removed: "- " };

/** On the phone app, always inline. The web has its own file. */
export function CodeDiff({ before, after }: DiffProps) {
  const theme = useTheme();
  return (
    <ScrollView horizontal>
      <View>
        {compareLines(before, after).map(({ kind, text }, index) => (
          <Text
            key={index}
            style={{
              fontFamily: "monospace",
              backgroundColor:
                kind === "same"
                  ? undefined
                  : `${theme[kind === "added" ? "accent" : "danger"]}22`,
            }}
          >
            {MARKS[kind] + text}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}
