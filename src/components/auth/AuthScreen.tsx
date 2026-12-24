import { useTranslation } from "react-i18next";
import { type ReactNode, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Field, Icon, Text } from "@/components/ui";
import { Reveal, Swap } from "@/components/motion";
import { APP_NAME } from "@/lib/about";
import { font, useIsWide, useTheme } from "@/lib/theme";
import { PreferencesBar } from "@/components/Preferences";
import { LiveCity, NIGHT } from "./LiveCity";

/** Between what is in the form, also for what opens and closes in it */
export const FORM_GAP = 16;

/** The pages someone sees without being logged in: the city, and one thing to do. */
export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();

  const form = (
    <View style={{ width: "100%", maxWidth: 400, gap: FORM_GAP }}>
      <View style={{ gap: 4 }}>
        <Swap text={title}>
          {(shown) => (
            <Text
              accessibilityRole="header"
              style={{ fontFamily: font.bold, fontSize: 26, lineHeight: 32 }}
            >
              {shown}
            </Text>
          )}
        </Swap>
        <Reveal open={!!subtitle} gap={4}>
          <Text tone="muted" style={{ fontSize: 15, lineHeight: 22 }}>
            {subtitle}
          </Text>
        </Reveal>
      </View>
      {children}
      <View style={{ alignItems: "center", marginTop: 8 }}>
        <PreferencesBar />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.surface }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {wide ? (
        <View style={{ flex: 1, flexDirection: "row" }}>
          <Showcase wide style={{ flex: 1.25 }} />
          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              flexGrow: 1,
              alignItems: "center",
              justifyContent: "center",
              padding: 40,
            }}
          >
            {form}
          </ScrollView>
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <Showcase
            style={{
              height: insets.top + Math.min(290, screen.height * 0.36),
              paddingTop: insets.top,
            }}
          />
          <View
            style={{
              flexGrow: 1,
              alignItems: "center",
              marginTop: -SHEET,
              padding: 20,
              paddingTop: 24,
              paddingBottom: 24 + insets.bottom,
              borderTopLeftRadius: SHEET,
              borderTopRightRadius: SHEET,
              backgroundColor: theme.surface,
            }}
          >
            {form}
          </View>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

/** How much the form goes over the city on a phone */
const SHEET = 20;

function Showcase({
  wide,
  style,
}: {
  wide?: boolean;
  style: { flex?: number; height?: number; paddingTop?: number };
}) {
  const { t } = useTranslation();
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  );
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
      style={[{ overflow: "hidden", backgroundColor: NIGHT.ground }, style]}
    >
      {size && <LiveCity {...size} />}
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          gap: wide ? 14 : 4,
          padding: wide ? 48 : 20,
          paddingBottom: wide ? 48 : SHEET + 18,
        }}
      >
        <Text
          style={{
            color: NIGHT.text,
            fontFamily: font.bold,
            fontSize: wide ? 56 : 32,
            lineHeight: wide ? 60 : 36,
            letterSpacing: wide ? -1.5 : -0.6,
          }}
        >
          {APP_NAME}
        </Text>
        <Text
          style={{
            maxWidth: 460,
            color: NIGHT.quiet,
            fontSize: wide ? 19 : 15,
            lineHeight: wide ? 28 : 21,
          }}
        >
          {wide ? t("auth.pitch") : t("auth.shortPitch")}
        </Text>
      </View>
    </View>
  );
}

/** Big enough for fingers, and for iPhones not to zoom in on it. */
const ROOMY = {
  minHeight: 48,
  paddingHorizontal: 14,
  borderRadius: 10,
  fontSize: 16,
};

export function AuthField(props: React.ComponentProps<typeof Field>) {
  return <Field {...props} style={[ROOMY, props.style]} />;
}

export function PasswordField(props: React.ComponentProps<typeof Field>) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [shown, setShown] = useState(false);
  return (
    <View>
      <AuthField
        {...props}
        secureTextEntry={!shown}
        autoCapitalize="none"
        autoCorrect={false}
        style={{ paddingRight: 52 }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={shown ? t("auth.hideTyped") : t("auth.showTyped")}
        onPress={() => setShown(!shown)}
        style={{
          position: "absolute",
          // Below the label, which has 20 and a gap of 4
          top: 24,
          right: 2,
          width: 48,
          height: 48,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={shown ? "eye-off" : "eye"} size={18} color={theme.muted} />
      </Pressable>
    </View>
  );
}

/** Something else to do, less important than the button. */
export function TextLink({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        alignSelf: "center",
        minHeight: 32,
        justifyContent: "center",
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text kind="strong" tone="onTime">
        {label}
      </Text>
    </Pressable>
  );
}
