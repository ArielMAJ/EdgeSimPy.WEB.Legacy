import { router } from "expo-router";
import { View } from "react-native";
import { Button, Panel, Row, Screen, Text } from "@/components/ui";
import { GLOSSARY, GUIDE } from "@/lib/glossary";
import { showAllHints, useHiddenHints } from "@/lib/hints";
import { useIsWide } from "@/lib/theme";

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
  const hidden = useHiddenHints();
  return (
    <Screen title="Guide">
      <Panel>
        <Text>
          When someone uses an app, a computer somewhere has to answer. If it is
          far, the answer is slow. Edge computing puts small servers around the
          city, close to people. But they are small, so not everything fits, and
          people move. Here you test algorithms that decide what runs where.
        </Text>
        <View style={{ flexDirection: wide ? "row" : "column", gap: 12 }}>
          {STEPS.map(({ title, text }, index) => (
            <View key={title} style={{ flex: wide ? 1 : undefined }}>
              <Text kind="heading">
                {index + 1}. {title}
              </Text>
              <Text tone="muted">{text}</Text>
            </View>
          ))}
        </View>
        <Row wrap>
          <Button
            kind="main"
            icon="play"
            label="New simulation"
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
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          alignItems: wide ? "flex-start" : undefined,
          gap: 12,
        }}
      >
        {GUIDE.map(({ title, terms }) => (
          <Panel key={title} style={{ flex: wide ? 1 : undefined }}>
            <Text kind="heading">{title}</Text>
            {terms.map((term) => (
              <View key={term}>
                <Text kind="strong">{GLOSSARY[term].title}</Text>
                <Text tone="muted">{GLOSSARY[term].text}</Text>
              </View>
            ))}
          </Panel>
        ))}
      </View>
    </Screen>
  );
}
