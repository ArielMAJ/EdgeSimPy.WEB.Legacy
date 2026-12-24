import { Linking, View } from "react-native";
import { APP_NAME, AUTHOR, SIMULATOR } from "@/lib/about";
import { Button, IconName, Row, Text } from "./ui";

/** Who made this app, and the simulator it uses. */
export function AboutThisApp() {
  return (
    <View style={{ gap: 12 }}>
      <Text>
        {APP_NAME} is a place to design cities, simulate them and watch where
        their services run, without writing code. It was made by {AUTHOR.name}.
      </Text>
      <Row wrap>
        <Open icon="user" label="Portfolio" url={AUTHOR.portfolio} />
        <Open icon="github" label="GitHub" url={AUTHOR.github} />
        <Open icon="linkedin" label="LinkedIn" url={AUTHOR.linkedin} />
        <Open icon="code" label="Code of this app" url={AUTHOR.code} />
      </Row>
    </View>
  );
}

export function AboutTheSimulator() {
  return (
    <View style={{ gap: 12 }}>
      <Text>
        The simulations run on EdgeSimPy, an open source simulator created by{" "}
        {SIMULATOR.authors}. {APP_NAME} is an independent project, which they
        didn&apos;t make and don&apos;t endorse.
      </Text>
      <View style={{ gap: 2 }}>
        <Text kind="strong">{SIMULATOR.paperTitle}</Text>
        <Text tone="muted">
          {SIMULATOR.authors}. {SIMULATOR.publishedIn}.
        </Text>
      </View>
      <Text>If you use these results in your research, cite their paper.</Text>
      <Row wrap>
        <Open icon="file-text" label="Read the paper" url={SIMULATOR.paper} />
        <Open icon="github" label="EdgeSimPy on GitHub" url={SIMULATOR.code} />
      </Row>
    </View>
  );
}

const Open = (props: { icon: IconName; label: string; url: string }) => (
  <Button
    icon={props.icon}
    label={props.label}
    onPress={() => Linking.openURL(props.url)}
  />
);
