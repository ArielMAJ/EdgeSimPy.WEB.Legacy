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
  FlatList,
  Modal,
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
import { GLOSSARY, Term, TermName } from "@/lib/glossary";
import {
  Theme,
  font,
  useControlHeight,
  useIsWide,
  useTheme,
} from "@/lib/theme";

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
  title: { fontFamily: font.bold, fontSize: 20, lineHeight: 26 },
  heading: { fontFamily: font.bold, fontSize: 15, lineHeight: 20 },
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
export function Tip({ about }: { about: TermName | Term }) {
  const { title, text } = typeof about === "string" ? GLOSSARY[about] : about;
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
        accessibilityLabel={`What is this? ${title}`}
        hitSlop={12}
        onPress={open}
        style={{ alignSelf: "center" }}
      >
        <Icon name="help-circle" size={14} color={theme.muted} />
      </Pressable>
      <Modal
        visible={at !== null}
        transparent
        animationType="none"
        onRequestClose={() => setAt(null)}
      >
        <Pressable
          accessibilityLabel="Close"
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
                borderRadius: 8,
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

export function Button({
  label,
  icon,
  onPress,
  kind = "quiet",
  disabled,
  busy,
  iconOnly,
  roomy,
}: {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  kind?: "main" | "quiet" | "danger";
  disabled?: boolean;
  busy?: boolean;
  /** The label is still read by screen readers */
  iconOnly?: boolean;
  /** For pages with a single thing to do */
  roomy?: boolean;
}) {
  const theme = useTheme();
  const height = useControlHeight();
  const inactive = disabled || busy;
  const color =
    kind === "main"
      ? theme.onAction
      : kind === "danger"
        ? theme.danger
        : theme.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: roomy ? 50 : height,
        minWidth: height,
        paddingHorizontal: iconOnly ? 8 : 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        borderRadius: roomy ? 10 : 6,
        borderWidth: kind === "main" ? 0 : 1,
        borderColor: theme.line,
        backgroundColor:
          kind !== "main" ? theme.surface : roomy ? theme.onTime : theme.action,
        opacity: inactive ? 0.5 : pressed ? 0.75 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        icon && <Icon name={icon} color={color} />
      )}
      {!iconOnly && (
        <Text
          kind="strong"
          style={[{ color }, roomy && { fontSize: 16, lineHeight: 22 }]}
          numberOfLines={1}
        >
          {label}
        </Text>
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
          borderRadius: 8,
          padding: 12,
          gap: 10,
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
  tip,
  hint,
  error,
  style,
  ...props
}: TextInputProps & {
  label: string;
  tip?: TermName | Term;
  hint?: string;
  error?: string;
}) {
  const theme = useTheme();
  const height = useControlHeight();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Label kind="strong" tip={tip}>
        {label}
      </Label>
      <TextInput
        accessibilityLabel={label}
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
            color: theme.ink,
            backgroundColor: theme.sunken,
            borderWidth: 1,
            borderColor: error
              ? theme.danger
              : focused
                ? theme.onTime
                : theme.line,
            borderRadius: 6,
            minHeight: height,
            paddingHorizontal: 10,
            paddingVertical: 6,
          },
          style,
        ]}
      />
      {(error || hint) && (
        <Text kind="small" tone={error ? "danger" : "muted"}>
          {error ?? hint}
        </Text>
      )}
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
  const theme = useTheme();
  const height = useControlHeight();
  const [draft, setDraft] = useState<string | null>(null);
  const change = (next: number) =>
    onChange(Math.min(max, Math.max(min, Math.round(next / step) * step)));
  const button = (icon: IconName, name: string, next: number, off: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}: ${label}`}
      accessibilityState={{ disabled: off }}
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
          borderColor: draft === null ? theme.line : theme.onTime,
          borderRadius: 6,
          backgroundColor: theme.sunken,
        }}
      >
        {button("minus", "Less", value - step, value <= min)}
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
              width,
              height: height - 2,
              padding: 0,
              textAlign: "center",
              color: theme.ink,
            },
          ]}
        />
        {button("plus", "More", value + step, value >= max)}
      </Row>
    </Row>
  );
}

export interface Option<T extends string | number> {
  value: T;
  label: string;
}

/** A few options, all visible. */
export function Choice<T extends string | number>({
  label,
  tip,
  options,
  value,
  onChange,
}: {
  label?: string;
  tip?: TermName | Term;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  const height = useControlHeight();
  return (
    <View style={{ gap: 4 }}>
      {label && (
        <Label kind="strong" tip={tip}>
          {label}
        </Label>
      )}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{
          flexDirection: "row",
          backgroundColor: theme.sunken,
          borderRadius: 6,
          borderWidth: 1,
          borderColor: theme.line,
          padding: 2,
        }}
      >
        {options.map((option) => {
          const chosen = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              onPress={() => onChange(option.value)}
              style={{
                flex: 1,
                minHeight: height - 6,
                paddingHorizontal: 8,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 4,
                backgroundColor: chosen ? theme.action : "transparent",
              }}
            >
              <Text
                kind="strong"
                numberOfLines={1}
                style={{ color: chosen ? theme.onAction : theme.ink }}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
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
  placeholder = "Choose one",
}: {
  label: string;
  tip?: TermName | Term;
  options: Option<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  placeholder?: string;
}) {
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
        accessibilityLabel={`${label}: ${chosen?.label ?? placeholder}`}
        onPress={() => setOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: height,
          paddingHorizontal: 10,
          borderRadius: 6,
          borderWidth: 1,
          borderColor: theme.line,
          backgroundColor: theme.sunken,
        }}
      >
        <Text
          style={{ flex: 1 }}
          tone={chosen ? "ink" : "muted"}
          numberOfLines={1}
        >
          {chosen?.label ?? placeholder}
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
                borderBottomWidth: 1,
                borderColor: theme.line,
              }}
            >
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
        accessibilityState={{ checked: value }}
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
        <Checkbox on={value} />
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

export function Checkbox({ on }: { on: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 18,
        height: 18,
        borderRadius: 4,
        borderWidth: 1.5,
        borderColor: theme.ink,
        backgroundColor: on ? theme.action : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {on && <Icon name="check" size={13} color={theme.onAction} />}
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
          accessibilityLabel="Close"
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
            borderTopLeftRadius: 12,
            borderTopRightRadius: 12,
            borderBottomLeftRadius: wide ? 12 : 0,
            borderBottomRightRadius: wide ? 12 : 0,
            padding: 16,
            paddingBottom: 16 + insets.bottom,
            gap: 12,
          }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <Text kind="heading" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </Text>
            <Button iconOnly icon="x" label="Close" onPress={onClose} />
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
  return (
    <Sheet
      title={title}
      open={open}
      onClose={onClose}
      footer={
        <Row style={{ justifyContent: "flex-end" }}>
          <Button label="Keep it" onPress={onClose} />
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
        padding: 10,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: theme[tone],
        backgroundColor: theme.surface,
      }}
    >
      <Icon
        name={tone === "muted" ? "info" : "alert-triangle"}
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
  title: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <Panel style={{ padding: 20, alignItems: "flex-start" }}>
      <Text kind="heading">{title}</Text>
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
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.error) {
    return (
      <Panel>
        <Notice>{query.error.message}</Notice>
        <Row>
          <Button
            icon="refresh-cw"
            label="Try again"
            onPress={() => query.refetch()}
          />
        </Row>
      </Panel>
    );
  }
  return <Loading label={loading} />;
}

export function Screen({
  title,
  tip,
  subtitle,
  actions,
  children,
  footer,
  narrow,
}: {
  title: string;
  tip?: TermName | Term;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  /** Stays visible below the content */
  footer?: ReactNode;
  narrow?: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: theme.ground }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 12,
          paddingTop: 12 + insets.top,
          paddingBottom: 20,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: narrow ? 640 : 1600, gap: 12 }}>
          <Row gap={8}>
            <View style={{ flex: 1 }}>
              <Label kind="title" accessibilityRole="header" tip={tip}>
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
      {footer}
    </View>
  );
}
