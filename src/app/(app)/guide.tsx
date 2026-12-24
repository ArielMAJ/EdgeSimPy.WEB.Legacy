import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, Choice, Panel, Row, Screen, Text } from "@/components/ui";
import { GLOSSARY, GUIDE } from "@/lib/glossary";
import { showAllHints, useHiddenHints } from "@/lib/hints";
import { useIsWide, useTheme } from "@/lib/theme";

/** For phones, where the whole titles don't fit */
const SHORT: Record<string, string> = {
  "The city": "City",
  "The simulation": "Simulation",
  "The results": "Results",
  "Your account": "Account",
};

const STEPS = [
  {
    title: "Create a scenario",
    text: "Say how big the city is, and how many servers and users it has. Or start from the example.",
  },
  {
    title: "Simulate it",
    text: "Choose one or more algorithms. Each one decides on which servers the services of your users run.",
  },
  {
    title: "Watch and compare",
    text: "Play it step by step, tap a user or a server to follow it, and compare algorithms side by side.",
  },
];

export default function Guide() {
  const wide = useIsWide();
  const theme = useTheme();
  const hidden = useHiddenHints();
  const [part, setPart] = useState(GUIDE[0].title);
  return (
    <Screen title="Guide">
      <Panel style={{ gap: 18, padding: wide ? 28 : 18 }}>
        <Text style={{ fontSize: 16, lineHeight: 25, maxWidth: 760 }}>
          When someone uses an app, a computer somewhere has to answer. If it is
          far, the answer is slow. Edge computing puts small servers around the
          city, close to people. But they are small, so not everything fits, and
          people move. Here you test algorithms that decide what runs where.
        </Text>
        <View style={{ flexDirection: wide ? "row" : "column", gap: 20 }}>
          {STEPS.map(({ title, text }, index) => (
            <View
              key={title}
              style={{
                flex: wide ? 1 : undefined,
                flexDirection: "row",
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme.accentSoft,
                }}
              >
                <Text kind="strong">{index + 1}</Text>
              </View>
              <View style={{ flex: 1, gap: 2, paddingTop: 4 }}>
                <Text kind="heading">{title}</Text>
                <Text tone="muted">{text}</Text>
              </View>
            </View>
          ))}
        </View>
        <Row wrap>
          <Button
            kind="main"
            icon="play"
            label="Simulate a city"
            onPress={() => router.push("/runs/new")}
          />
          {!!hidden?.size && (
            <Button
              icon="eye"
              label="Show the tips I closed"
              onPress={showAllHints}
            />
          )}
        </Row>
      </Panel>
      <Text kind="title" accessibilityRole="header" style={{ marginTop: 10 }}>
        What each word means
      </Text>
      <Choice
        options={GUIDE.map(({ title }) => ({
          value: title,
          label: wide ? title : SHORT[title],
        }))}
        value={part}
        onChange={setPart}
      />
      <Panel style={{ padding: wide ? 28 : 18 }}>
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            flexWrap: wide ? "wrap" : "nowrap",
            columnGap: 40,
            rowGap: 20,
          }}
        >
          {GUIDE.find(({ title }) => title === part)!.terms.map((term) => (
            <View
              key={term}
              style={{ width: wide ? "47%" : undefined, gap: 2 }}
            >
              <Text kind="heading">{GLOSSARY[term].title}</Text>
              <Text tone="muted">{GLOSSARY[term].text}</Text>
            </View>
          ))}
        </View>
      </Panel>
    </Screen>
  );
}
