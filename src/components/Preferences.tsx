import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { LANGUAGES, type Language } from "@/i18n";
import { languagePreference } from "@/i18n/language";
import { RADIUS, themePreference, useMode, useTheme } from "@/lib/theme";
import { NIGHT } from "./auth/LiveCity";
import { Flag } from "./Flag";
import { Choice, Icon, type IconName, Panel, Select, Sheet, Text } from "./ui";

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

/** Always at hand: the language on the left, and one press for light or dark. */
export function PreferencesBar({ night }: { night?: boolean }) {
  const { t, i18n } = useTranslation();
  const mode = useMode();
  const [open, setOpen] = useState(false);
  const other = mode === "dark" ? "light" : "dark";
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      <BarButton
        grows
        night={night}
        picture={<Flag of={i18n.language as Language} />}
        label={t("preferences.title")}
        text={LANGUAGES[i18n.language as Language]}
        onPress={() => setOpen(true)}
      />
      <BarButton
        night={night}
        icon={other === "dark" ? "moon" : "sun"}
        label={
          other === "dark"
            ? t("preferences.useDark")
            : t("preferences.useLight")
        }
        onPress={() => themePreference.save(other)}
      />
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

function BarButton({
  icon,
  picture,
  label,
  text,
  night,
  grows,
  onPress,
}: {
  icon?: IconName;
  picture?: ReactNode;
  label: string;
  text?: string;
  /** On the dark blue of the navigation */
  night?: boolean;
  grows?: boolean;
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
        flexGrow: grows && night ? 1 : 0,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 38,
        minWidth: 42,
        paddingHorizontal: 12,
        borderRadius: RADIUS.control,
        borderWidth: 1,
        borderColor: night ? NIGHT.cell : theme.line,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {picture}
      {icon && <Icon name={icon} size={15} color={color} />}
      {text && (
        <Text kind="strong" style={{ color }}>
          {text}
        </Text>
      )}
    </Pressable>
  );
}
