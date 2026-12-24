import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { LANGUAGES, type Language } from "@/i18n";
import { languagePreference } from "@/i18n/language";
import { RADIUS, themePreference, useMode, useTheme } from "@/lib/theme";
import { NIGHT } from "./auth/LiveCity";
import { Flag } from "./Flag";
import { TwoWaySwitch } from "./TwoWaySwitch";
import { Choice, Icon, Panel, Select, Sheet, Text } from "./ui";

/** The language, and light or dark. Both stay in this device. */
export function Preferences() {
  const { t } = useTranslation();
  return (
    <>
      <Select
        label={t("preferences.language")}
        value={languagePreference.use()}
        onChange={languagePreference.save}
        options={[
          {
            value: "device",
            label: t("preferences.automatic"),
            picture: <Icon name="globe" size={21} />,
          },
          ...Object.entries(LANGUAGES).map(([value, label]) => ({
            value: value as Language,
            label,
            picture: <Flag of={value as Language} />,
          })),
        ]}
      />
      <Choice
        label={t("preferences.appearance")}
        value={themePreference.use() ?? "device"}
        onChange={themePreference.save}
        options={[
          { value: "device", label: t("preferences.automatic") },
          { value: "light", label: t("preferences.light") },
          { value: "dark", label: t("preferences.dark") },
        ]}
      />
    </>
  );
}

export function PreferencesPanel() {
  const { t } = useTranslation();
  return (
    <Panel>
      <Text kind="heading">{t("preferences.title")}</Text>
      <Preferences />
    </Panel>
  );
}

/** Always at hand: the language on the left, and light or dark. */
export function PreferencesBar({ night }: { night?: boolean }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      <BarButton
        night={night}
        picture={<Flag of={i18n.language as Language} />}
        label={t("preferences.title")}
        text={LANGUAGES[i18n.language as Language]}
        onPress={() => setOpen(true)}
      />
      <DarkSwitch night={night} />
      <Sheet
        open={open}
        title={t("preferences.title")}
        onClose={() => setOpen(false)}
      >
        <Preferences />
      </Sheet>
    </View>
  );
}

/** A sun and a moon, with the current one highlighted. */
function DarkSwitch({ night }: { night?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const line = night ? NIGHT.cell : theme.line;
  const color = (chosen: boolean) =>
    night
      ? chosen
        ? NIGHT.text
        : NIGHT.quiet
      : chosen
        ? theme.ink
        : theme.waiting;
  return (
    <TwoWaySwitch
      label={t("preferences.darkMode")}
      on={useMode() === "dark"}
      onChange={(on) => themePreference.save(on ? "dark" : "light")}
      style={{
        padding: 3,
        borderRadius: RADIUS.control,
        borderWidth: 1,
        borderColor: line,
        backgroundColor: night ? undefined : theme.ground,
      }}
      sideStyle={{ width: night ? 27 : 34, height: 30 }}
      thumbStyle={{
        borderRadius: RADIUS.control - 3,
        backgroundColor: night ? NIGHT.cell : theme.surface,
        borderWidth: night ? 0 : 1,
        borderColor: line,
      }}
    >
      {(shown) => [
        <Icon key="sun" name="sun" size={15} color={color(shown === 0)} />,
        <Icon key="moon" name="moon" size={15} color={color(shown === 1)} />,
      ]}
    </TwoWaySwitch>
  );
}

function BarButton({
  picture,
  label,
  text,
  night,
  onPress,
}: {
  picture: ReactNode;
  label: string;
  text: string;
  /** On the dark blue of the navigation */
  night?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const color = night ? NIGHT.quiet : theme.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: night ? 1 : 0,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: night ? 6 : 8,
        minHeight: 38,
        minWidth: 42,
        paddingHorizontal: night ? 8 : 12,
        borderRadius: RADIUS.control,
        borderWidth: 1,
        borderColor: night ? NIGHT.cell : theme.line,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {picture}
      <Text kind="strong" style={{ color }}>
        {text}
      </Text>
    </Pressable>
  );
}
