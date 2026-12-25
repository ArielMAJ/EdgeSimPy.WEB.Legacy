import { useTranslation } from "react-i18next";
import Feather from "@expo/vector-icons/Feather";
import {
  ComponentProps,
  ComponentRef,
  ReactNode,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  Text as NativeText,
  TextInput,
  TextInputProps,
  TextProps as NativeTextProps,
  TextStyle,
  View,
  ViewStyle,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/lib/api";
import { useCurrentUser } from "@/lib/data";
import { Term, TermName, explain } from "@/lib/glossary";
import {
  RADIUS,
  Theme,
  font,
  useControlHeight,
  useIsWide,
  useTheme,
} from "@/lib/theme";
import { useWayBack } from "@/lib/way-back";
import {
  Morph,
  Reveal,
  Swap,
  Thumb,
  softColor,
  useSlide,
  useSmooth,
} from "./motion";
import { Toasts } from "@/components/Toasts";

export type IconName = ComponentProps<typeof Feather>["name"];

export function Icon({
  name,
  size = 16,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const theme = useTheme();
  return <Feather name={name} size={size} color={color ?? theme.ink} />;
}

const TEXT_STYLES = {
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 30 },
  heading: { fontFamily: font.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  strong: { fontFamily: font.medium, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: font.regular, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export interface TextProps extends NativeTextProps {
  kind?: keyof typeof TEXT_STYLES;
  tone?: keyof Theme;
}

export function Text({
  kind = "body",
  tone = "ink",
  style,
  ...props
}: TextProps) {
  const theme = useTheme();
  return (
    <NativeText
      {...props}
      style={[TEXT_STYLES[kind], { color: theme[tone] }, style]}
    />
  );
}

const TIP_WIDTH = 288;

/** A small question mark that explains the word next to it. */
export function Tip({
  about,
  color,
}: {
  about: TermName | Term;
  color?: string;
}) {
  const { t } = useTranslation();
  const { title, text } = typeof about === "string" ? explain(about) : about;
  const theme = useTheme();
  const screen = useWindowDimensions();
  const button = useRef<ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<{ x: number; y: number; size: number } | null>(
    null
  );
  const open = () =>
    button.current?.measureInWindow((x, y, width, height) =>
      setAt({ x: x + width / 2, y, size: height })
    );
  const below = at !== null && at.y < screen.height * 0.6;
  return (
    <>
      <Pressable
        ref={button}
        accessibilityRole="button"
        accessibilityLabel={t("common.whatIsThis", { title })}
        hitSlop={12}
        onPress={open}
        style={{ alignSelf: "center" }}
      >
        <Icon name="help-circle" size={14} color={color ?? theme.muted} />
      </Pressable>
      <Modal
        visible={at !== null}
        transparent
        animationType="none"
        onRequestClose={() => setAt(null)}
      >
        <Pressable
          accessibilityLabel={t("common.close")}
          onPress={() => setAt(null)}
          style={{ flex: 1 }}
        >
          {at && (
            <View
              accessibilityLiveRegion="polite"
              style={{
                position: "absolute",
                left: Math.max(
                  8,
                  Math.min(at.x - TIP_WIDTH / 2, screen.width - TIP_WIDTH - 8)
                ),
                ...(below
                  ? { top: at.y + at.size + 6 }
                  : { bottom: screen.height - at.y + 6 }),
                width: TIP_WIDTH,
                padding: 12,
                gap: 4,
                borderRadius: RADIUS.control,
                backgroundColor: theme.action,
              }}
            >
              <Text kind="strong" tone="onAction">
                {title}
              </Text>
              <Text tone="onAction">{text}</Text>
            </View>
          )}
        </Pressable>
      </Modal>
    </>
  );
}

/** A piece of text followed by its explanation. */
export function Label({
  children,
  tip,
  ...props
}: TextProps & { tip?: TermName | Term }) {
  if (!tip) return <Text {...props}>{children}</Text>;
  return (
    <Row gap={5} style={{ flexShrink: 1 }}>
      <Text {...props} style={[{ flexShrink: 1 }, props.style]}>
        {children}
      </Text>
      <Tip about={tip} />
    </Row>
  );
}

export function Row({
  children,
  style,
  gap = 8,
  wrap,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
  wrap?: boolean;
}) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap,
          flexWrap: wrap ? "wrap" : "nowrap",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface Brand {
  fill: string;
  line: string;
  ink: string;
  font?: string;
}

export function Button({
  label,
  spoken = label,
  icon,
  mark,
  brand,
  onPress,
  kind = "quiet",
  disabled,
  busy,
  iconOnly,
  roomy,
  faces,
}: {
  label: string;
  /** For screen readers, when the label alone doesn't say what it is about */
  spoken?: string;
  icon?: IconName;
  /** In the place of the icon, such as the one of a company */
  mark?: ReactNode;
  /** The colors and the font that a company asks for in its own button */
  brand?: Brand;
  onPress?: () => void;
  kind?: "main" | "quiet" | "danger";
  disabled?: boolean;
  busy?: boolean;
  /** The label is still read by screen readers */
  iconOnly?: boolean;
  /** For pages with a single thing to do */
  roomy?: boolean;
  /** Everything it can show, when it answers in its own place. `label` is the one now */
  faces?: { label: string; icon: IconName }[];
}) {
  const theme = useTheme();
  const height = useControlHeight();
  const inactive = disabled || busy;
  const color = brand
    ? brand.ink
    : kind === "main"
      ? theme.onAccent
      : kind === "danger"
        ? theme.danger
        : theme.ink;
  const name = (shown: string) => (
    <Text
      kind="strong"
      style={[
        { color },
        roomy && { fontSize: 16, lineHeight: 22 },
        !!brand?.font && { fontFamily: brand.font },
      ]}
      numberOfLines={1}
    >
      {shown}
    </Text>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      aria-disabled={inactive}
      aria-busy={busy}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: roomy ? 50 : height,
        minWidth: height,
        maxWidth: "100%",
        paddingHorizontal: iconOnly ? 8 : 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: brand ? 10 : 6,
        borderRadius: roomy ? 10 : RADIUS.control,
        borderWidth: kind === "main" ? 0 : 1,
        borderColor: brand ? brand.line : theme.line,
        backgroundColor: brand
          ? brand.fill
          : kind === "main"
            ? theme.accent
            : theme.surface,
        opacity: inactive ? 0.5 : pressed ? 0.75 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        (mark ?? (!faces && icon && <Icon name={icon} color={color} />))
      )}
      {faces ? (
        <Morph names={faces.map((face) => face.label)} shown={label}>
          {(shown) => (
            <Row gap={6}>
              <Icon
                name={faces.find((face) => face.label === shown)!.icon}
                color={color}
              />
              {!iconOnly && name(shown)}
            </Row>
          )}
        </Morph>
      ) : (
        !iconOnly && <Swap text={label}>{name}</Swap>
      )}
    </Pressable>
  );
}

export function Panel({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderRadius: RADIUS.panel,
          borderWidth: 1,
          borderColor: theme.edge,
          padding: 16,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Field({
  label,
  name = label,
  tip,
  hint,
  error,
  style,
  ...props
}: TextInputProps & {
  label?: string;
  /** For screen readers, when there is no label */
  name?: string;
  tip?: TermName | Term;
  hint?: string;
  error?: string;
}) {
  const theme = useTheme();
  const height = useControlHeight();
  const fontSize = useIsWide() ? 14 : 16;
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      {label && (
        <Label kind="strong" tip={tip}>
          {label}
        </Label>
      )}
      <TextInput
        accessibilityLabel={name}
        placeholderTextColor={theme.muted}
        {...props}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        style={[
          TEXT_STYLES.body,
          {
            // With less, phones bring the page closer when it is pressed
            fontSize,
            color: theme.ink,
            backgroundColor: theme.sunken,
            borderWidth: 1,
            borderColor: error
              ? theme.danger
              : focused
                ? theme.accent
                : theme.line,
            borderRadius: RADIUS.control,
            minHeight: height,
            paddingHorizontal: 10,
            paddingVertical: 6,
          },
          style,
        ]}
      />
      <Reveal open={!!(error || hint)} gap={4}>
        <Text kind="small" tone={error ? "danger" : "muted"}>
          {error ?? hint}
        </Text>
      </Reveal>
    </View>
  );
}

/** The name on the left and the number on the right, so many fit in a screen. */
export function NumberField({
  label,
  tip,
  hint,
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  width = 64,
}: {
  label: string;
  tip?: TermName | Term;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Of the number, for the ones with many digits */
  width?: number;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const height = useControlHeight();
  const wide = useIsWide();
  const [draft, setDraft] = useState<string | null>(null);
  const change = (next: number) =>
    onChange(Math.min(max, Math.max(min, Math.round(next / step) * step)));
  const button = (icon: IconName, name: string, next: number, off: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      aria-disabled={off}
      disabled={off}
      onPress={() => change(next)}
      style={{
        width: height,
        height: height - 2,
        alignItems: "center",
        justifyContent: "center",
        opacity: off ? 0.3 : 1,
      }}
    >
      <Icon name={icon} />
    </Pressable>
  );
  return (
    <Row gap={12}>
      <View style={{ flex: 1 }}>
        <Label kind="strong" tip={tip}>
          {label}
        </Label>
        {hint && (
          <Text kind="small" tone="muted">
            {hint}
          </Text>
        )}
      </View>
      <Row
        gap={0}
        style={{
          borderWidth: 1,
          borderColor: draft === null ? theme.line : theme.accent,
          borderRadius: RADIUS.control,
          backgroundColor: theme.sunken,
        }}
      >
        {button(
          "minus",
          t("common.less", { label }),
          value - step,
          value <= min
        )}
        <TextInput
          accessibilityLabel={label}
          keyboardType="number-pad"
          selectTextOnFocus
          value={draft ?? String(value)}
          onFocus={() => setDraft(String(value))}
          onChangeText={setDraft}
          onBlur={() => {
            const number = Number(draft);
            if (draft?.trim() && Number.isFinite(number)) change(number);
            setDraft(null);
          }}
          style={[
            TEXT_STYLES.strong,
            {
              fontSize: wide ? 14 : 16,
              width,
              height: height - 2,
              padding: 0,
              textAlign: "center",
              color: theme.ink,
            },
          ]}
        />
        {button(
          "plus",
          t("common.more", { label }),
          value + step,
          value >= max
        )}
      </Row>
    </Row>
  );
}

export interface Option<T extends string | number> {
  value: T;
  label: string;
  /** In lists, before the label */
  picture?: ReactNode;
}

/** A few options, all visible: press one, or drag the chosen one. */
export function Choice<T extends string | number>({
  label,
  name = label,
  tip,
  options,
  value,
  onChange,
}: {
  label?: string;
  /** For screen readers, when there is no label */
  name?: string;
  tip?: TermName | Term;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  const height = useControlHeight();
  const slide = useSlide({
    index: options.findIndex((option) => option.value === value),
    count: options.length,
    onChange: (index) => onChange(options[index].value),
  });
  return (
    <View style={{ gap: 4 }}>
      {label && (
        <Label kind="strong" tip={tip}>
          {label}
        </Label>
      )}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={name}
        {...slide.around}
        style={[
          slide.around.style,
          {
            backgroundColor: theme.ground,
            borderRadius: RADIUS.control + 2,
            borderWidth: 1,
            borderColor: theme.edge,
            padding: 3,
          },
        ]}
      >
        <View style={{ flexDirection: "row" }} {...slide.row}>
          <Thumb
            position={slide.position}
            count={options.length}
            style={{
              borderRadius: RADIUS.control - 1,
              borderWidth: 1,
              borderColor: theme.line,
              backgroundColor: theme.surface,
            }}
          />
          {options.map((option, index) => {
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                aria-checked={option.value === value}
                onPress={slide.pressed(() => onChange(option.value))}
                style={{
                  flex: 1,
                  minHeight: height - 6,
                  paddingHorizontal: 8,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  kind="strong"
                  numberOfLines={1}
                  tone={index === slide.shown ? "ink" : "muted"}
                  style={softColor}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** Many options, chosen from a list. */
export function Select<T extends string | number>({
  label,
  tip,
  options,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  tip?: TermName | Term;
  options: Option<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  placeholder?: string;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const height = useControlHeight();
  const [open, setOpen] = useState(false);
  const chosen = options.find((option) => option.value === value);
  return (
    <View style={{ gap: 4 }}>
      <Label kind="strong" tip={tip}>
        {label}
      </Label>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen?.label ?? placeholder ?? t("common.chooseOne")}`}
        onPress={() => setOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: height,
          paddingHorizontal: 10,
          borderRadius: RADIUS.control,
          borderWidth: 1,
          borderColor: theme.line,
          backgroundColor: theme.sunken,
        }}
      >
        {chosen?.picture}
        <Text
          style={{ flex: 1 }}
          tone={chosen ? "ink" : "muted"}
          numberOfLines={1}
        >
          {chosen?.label ?? placeholder ?? t("common.chooseOne")}
        </Text>
        <Icon name="chevron-down" />
      </Pressable>
      <Sheet
        title={label}
        open={open}
        onClose={() => setOpen(false)}
        scrolls={false}
      >
        <FlatList
          data={options}
          keyExtractor={(option) => String(option.value)}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onChange(item.value);
                setOpen(false);
              }}
              style={{
                minHeight: height + 4,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                borderBottomWidth: 1,
                borderColor: theme.line,
              }}
            >
              {item.picture}
              <Text style={{ flex: 1 }}>{item.label}</Text>
              {item.value === value && <Icon name="check" />}
            </Pressable>
          )}
        />
      </Sheet>
    </View>
  );
}

export function Toggle({
  label,
  tip,
  hint,
  value,
  onChange,
}: {
  label: string;
  tip?: TermName | Term;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const height = useControlHeight();
  return (
    <Row gap={5}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        aria-checked={value}
        onPress={() => onChange(!value)}
        style={{
          flexDirection: "row",
          flexShrink: 1,
          gap: 10,
          minHeight: height,
          paddingVertical: 3,
          alignItems: "center",
        }}
      >
        <Switch on={value} />
        <View style={{ flexShrink: 1 }}>
          <Text kind="strong">{label}</Text>
          {hint && (
            <Text kind="small" tone="muted">
              {hint}
            </Text>
          )}
        </View>
      </Pressable>
      {tip && <Tip about={tip} />}
    </Row>
  );
}

/** Drawn, as the pressable around it is what is pressed and read aloud. */
function Switch({ on }: { on: boolean }) {
  const theme = useTheme();
  const position = useSmooth(on ? 1 : 0);
  return (
    <Animated.View
      style={{
        width: 36,
        height: 22,
        padding: 3,
        borderRadius: 11,
        backgroundColor: position.interpolate({
          inputRange: [0, 1],
          outputRange: [theme.waiting, theme.accent],
        }),
      }}
    >
      <Animated.View
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          marginLeft: position.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 14],
          }),
          backgroundColor: theme.surface,
        }}
      />
    </Animated.View>
  );
}

/** An option with its explanation, which can be chosen together with others. */
export function OptionCard({
  label,
  hint,
  tip,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  tip?: TermName | Term;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const wide = useIsWide();
  const theme = useTheme();
  return (
    <View
      style={{
        // Two in each line when there is room
        flexBasis: wide ? "45%" : undefined,
        flexGrow: 1,
        flexDirection: "row",
        gap: 6,
        padding: 14,
        borderRadius: RADIUS.control + 2,
        borderWidth: 2,
        borderColor: value ? theme.accent : theme.edge,
        backgroundColor: value ? theme.accentSoft : theme.surface,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        aria-checked={value}
        onPress={() => onChange(!value)}
        style={{ flex: 1, gap: 6 }}
      >
        <Row gap={10}>
          <Checkbox on={value} />
          <Text kind="heading">{label}</Text>
        </Row>
        <Text kind="small" tone={value ? "ink" : "muted"}>
          {hint}
        </Text>
      </Pressable>
      {tip && (
        <View style={{ alignSelf: "flex-start", paddingTop: 4 }}>
          <Tip about={tip} />
        </View>
      )}
    </View>
  );
}

/** The first letters of a name, in a circle. */
export function Avatar({
  name,
  size = 34,
  photo,
}: {
  name: string;
  size?: number;
  /** Over the letters, which stay when it can't be loaded */
  photo?: string;
}) {
  const theme = useTheme();
  const [isLoaded, setIsLoaded] = useState(false);
  const seen = useSmooth(isLoaded ? 1 : 0);
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = [words[0], words.length > 1 ? words[words.length - 1] : ""]
    .map((word) => word?.[0] ?? "")
    .join("")
    .toUpperCase();
  return (
    <View
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.accentSoft,
      }}
    >
      {letters ? (
        <Text
          kind="strong"
          style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }}
        >
          {letters}
        </Text>
      ) : (
        <Icon name="user" size={size * 0.5} />
      )}
      {photo && (
        <Animated.Image
          source={{ uri: photo }}
          onLoad={() => setIsLoaded(true)}
          style={{
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            opacity: seen,
          }}
        />
      )}
    </View>
  );
}

export function Checkbox({ on }: { on: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 18,
        height: 18,
        borderRadius: 5,
        borderWidth: 1.5,
        borderColor: on ? theme.accent : theme.waiting,
        backgroundColor: on ? theme.accent : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {on && <Icon name="check" size={13} color={theme.onAccent} />}
    </View>
  );
}

export function Sheet({
  title,
  open,
  onClose,
  children,
  footer,
  scrolls = true,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** False when what is inside already scrolls */
  scrolls?: boolean;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: wide ? "center" : "flex-end",
          alignItems: "center",
        }}
      >
        <Pressable
          accessibilityLabel={t("common.close")}
          onPress={onClose}
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "#0D192499",
          }}
        />
        <View
          accessibilityViewIsModal
          style={{
            width: "100%",
            maxWidth: 560,
            maxHeight: "88%",
            backgroundColor: theme.surface,
            borderTopLeftRadius: 18,
            borderTopRightRadius: 18,
            borderBottomLeftRadius: wide ? 18 : 0,
            borderBottomRightRadius: wide ? 18 : 0,
            padding: 20,
            paddingBottom: 20 + insets.bottom,
            gap: 14,
          }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <Text kind="heading" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </Text>
            <Button
              iconOnly
              icon="x"
              label={t("common.close")}
              onPress={onClose}
            />
          </Row>
          {scrolls ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 12 }}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={{ flexShrink: 1 }}>{children}</View>
          )}
          {footer}
        </View>
      </View>
      {/* On a phone's own system, nothing outside of it appears over it */}
      {open && Platform.OS !== "web" && <Toasts />}
    </Modal>
  );
}

export function ConfirmSheet({
  title,
  message,
  action,
  open,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  action: string;
  open: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet
      title={title}
      open={open}
      onClose={onClose}
      footer={
        <Row style={{ justifyContent: "flex-end" }}>
          <Button label={t("common.keepIt")} onPress={onClose} />
          <Button
            kind="danger"
            label={action}
            busy={busy}
            onPress={onConfirm}
          />
        </Row>
      }
    >
      <Text>{message}</Text>
    </Sheet>
  );
}

const ICON_OF = { danger: "alert-circle", late: "alert-triangle" } as const;

/** What stays in the page. For what goes away by itself, see Toasts. */
export function Notice({
  tone = "danger",
  children,
}: {
  tone?: "danger" | "late" | "muted";
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: "row",
        gap: 8,
        padding: 12,
        borderRadius: RADIUS.control,
        // Only a hint of the colour, on top of whatever is behind
        backgroundColor: `${theme[tone]}1A`,
      }}
    >
      <Icon
        name={tone === "muted" ? "info" : ICON_OF[tone]}
        color={theme[tone]}
      />
      <Text style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

export function Empty({
  title,
  message,
  children,
}: {
  title?: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <Panel style={{ padding: 20, alignItems: "flex-start" }}>
      {title && <Text kind="heading">{title}</Text>}
      <Text tone="muted" style={{ maxWidth: 520 }}>
        {message}
      </Text>
      {children}
    </Panel>
  );
}

export function Loading({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <Row style={{ padding: 24, justifyContent: "center" }}>
      <ActivityIndicator color={theme.ink} />
      <Text tone="muted">{label}</Text>
    </Row>
  );
}

/** Loading, failed or ready: the three states of anything that is fetched. */
export function Fetched<T>({
  query,
  loading,
  children,
}: {
  query: {
    data: T | undefined;
    error: Error | null;
    refetch: () => unknown;
  };
  loading: string;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  if (query.data !== undefined) return <>{children(query.data)}</>;
  // The same for what doesn't exist and for what is of someone else
  if (query.error instanceof ApiError && query.error.code === "NOT_FOUND") {
    return <NotHere />;
  }
  if (query.error) {
    return (
      <Panel>
        <Notice>{query.error.message}</Notice>
        <Row>
          <Button
            icon="refresh-cw"
            label={t("common.tryAgain")}
            onPress={() => query.refetch()}
          />
        </Row>
      </Panel>
    );
  }
  return <Loading label={loading} />;
}

function NotHere() {
  const { t } = useTranslation();
  // Until then, nothing that was shared with their email opens
  const isUnproven = useCurrentUser().data?.isEmailConfirmed === false;
  return (
    <Panel style={{ alignItems: "center", gap: 10, paddingVertical: 36 }}>
      <Icon name="lock" size={26} />
      <Text kind="heading" style={{ textAlign: "center" }}>
        {t("notHere.title")}
      </Text>
      <Text tone="muted" style={{ textAlign: "center", maxWidth: 460 }}>
        {t(isUnproven ? "notHere.confirm" : "notHere.text")}
      </Text>
    </Panel>
  );
}

export function Screen({
  title,
  tip,
  subtitle,
  actions,
  children,
  footer,
  full,
  upTo,
}: {
  title: string;
  tip?: TermName | Term;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  /** Stays visible below the content */
  footer?: ReactNode;
  /** For maps and charts, which use all the room there is */
  full?: boolean;
  /** Offers to go up to here, once it is out of sight on a phone */
  upTo?: { y: number; label: string };
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const back = useWayBack();
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [isPast, setIsPast] = useState(false);
  const wide = useIsWide();
  const around = wide ? (full ? 16 : 28) : 14;
  return (
    <View style={{ flex: 1, backgroundColor: theme.ground }}>
      <ScrollView
        ref={page}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={50}
        onScroll={
          upTo &&
          (({ nativeEvent }) => setIsPast(nativeEvent.contentOffset.y > upTo.y))
        }
        // Without its own layer, so that something inside can cover the whole screen
        style={Platform.OS === "web" && { transform: "none" }}
        contentContainerStyle={{
          padding: around,
          paddingTop: around + insets.top,
          paddingBottom: upTo ? 74 : 28,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: full ? 1600 : 1160, gap: 14 }}>
          <Row gap={8}>
            {back && (
              <Button
                iconOnly
                icon="arrow-left"
                label={t("common.back")}
                onPress={back}
              />
            )}
            <View style={{ flex: 1 }}>
              <Label
                kind="title"
                accessibilityRole="header"
                tip={tip}
                numberOfLines={2}
                // By a button, a long name would take half of a phone
                style={!wide && back && { fontSize: 19, lineHeight: 24 }}
              >
                {title}
              </Label>
              {subtitle && <Text tone="muted">{subtitle}</Text>}
            </View>
            {actions && (
              <Row wrap gap={6}>
                {actions}
              </Row>
            )}
          </Row>
          {children}
        </View>
      </ScrollView>
      {upTo && (
        <UpButton
          open={isPast}
          label={upTo.label}
          onPress={() =>
            page.current?.scrollTo({ y: upTo.y - 44, animated: true })
          }
        />
      )}
      {footer}
    </View>
  );
}

/** Round and small, over the end of the page. */
function UpButton({
  open,
  label,
  onPress,
}: {
  open: boolean;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const shown = useSmooth(open ? 1 : 0);
  return (
    <Animated.View
      pointerEvents={open ? "box-none" : "none"}
      aria-hidden={!open}
      style={{
        position: "absolute",
        bottom: 14,
        left: 0,
        right: 0,
        alignItems: "center",
        opacity: shown,
        transform: [
          {
            translateY: shown.interpolate({
              inputRange: [0, 1],
              outputRange: [16, 0],
            }),
          },
        ],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={!open}
        onPress={onPress}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.accent,
          opacity: pressed ? 0.8 : 1,
          boxShadow: "0 3px 12px rgba(13, 25, 36, 0.28)",
        })}
      >
        <Icon name="arrow-up" size={20} color={theme.onAccent} />
      </Pressable>
    </Animated.View>
  );
}
