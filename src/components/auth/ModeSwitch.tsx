import { useTranslation } from "react-i18next";
import { softColor } from "@/components/motion";
import { TwoWaySwitch } from "@/components/TwoWaySwitch";
import { Text } from "@/components/ui";
import { useTheme } from "@/lib/theme";

export type Mode = "login" | "register";

/** Between logging in and creating an account. */
export function ModeSwitch({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const side = (label: string, chosen: boolean) => (
    <Text kind="strong" tone={chosen ? "ink" : "muted"} style={softColor}>
      {label}
    </Text>
  );
  return (
    <TwoWaySwitch
      label={t("auth.createAccount")}
      on={mode === "register"}
      onChange={(on) => onChange(on ? "register" : "login")}
      style={{ padding: 4, borderRadius: 12, backgroundColor: theme.ground }}
      sideStyle={{ flex: 1, minHeight: 40 }}
      thumbStyle={{ borderRadius: 8, backgroundColor: theme.surface }}
    >
      {(shown) => [
        side(t("auth.logIn"), shown === 0),
        side(t("auth.createAccount"), shown === 1),
      ]}
    </TwoWaySwitch>
  );
}
