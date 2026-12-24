import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Icon, Text } from "@/components/ui";
import { checkPassword } from "@/lib/password";
import { useTheme } from "@/lib/theme";

/** What a new password needs, checked one by one while it is written. */
export function PasswordRules({ password }: { password: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text kind="small" tone="muted">
        {t("auth.passwordNeeds")}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 4 }}>
        {checkPassword(password).map(({ name, done }) => (
          <View
            key={name}
            accessible
            accessibilityRole="checkbox"
            accessibilityLabel={t(`auth.rules.${name}`)}
            aria-checked={done}
            aria-readonly
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              width: "50%",
              paddingRight: 8,
            }}
          >
            <Icon
              name={done ? "check-circle" : "circle"}
              size={14}
              color={done ? theme.accent : theme.waiting}
            />
            <Text
              kind="small"
              tone={done ? "ink" : "muted"}
              style={{ flexShrink: 1 }}
            >
              {t(`auth.rules.${name}`)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
