import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { softColor, Thumb, useSlide } from "@/components/motion";
import { Text } from "@/components/ui";
import { useTheme } from "@/lib/theme";

const MODES = ["login", "register"] as const;
export type Mode = (typeof MODES)[number];

/** Between logging in and creating an account: press anywhere to change, or drag it. */
export function ModeSwitch({
  mode,
  onChange,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const index = MODES.indexOf(mode);
  const slide = useSlide({
    index,
    count: MODES.length,
    onChange: (next) => onChange(MODES[next]),
  });
  const change = slide.pressed(() => onChange(MODES[1 - index]));
  // Browsers only turn Enter into a press here, and people also expect the space bar
  const keyboard = {
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (event.key !== " ") return;
      event.preventDefault();
      change();
    },
  } as object;
  return (
    <View {...slide.around}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={t("auth.createAccount")}
        aria-checked={mode === "register"}
        onPress={change}
        {...keyboard}
        style={{ padding: 4, borderRadius: 12, backgroundColor: theme.ground }}
      >
        <View style={{ flexDirection: "row" }} {...slide.row}>
          <Thumb
            position={slide.position}
            count={MODES.length}
            style={{ borderRadius: 8, backgroundColor: theme.surface }}
          />
          {[t("auth.logIn"), t("auth.createAccount")].map((label, i) => (
            <View
              key={MODES[i]}
              style={{
                flex: 1,
                minHeight: 40,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                kind="strong"
                tone={i === slide.shown ? "ink" : "muted"}
                style={softColor}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      </Pressable>
    </View>
  );
}
