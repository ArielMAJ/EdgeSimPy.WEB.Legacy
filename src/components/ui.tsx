import Feather from "@expo/vector-icons/Feather";
import { ComponentProps, ReactNode, useState } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Theme, font, useTheme } from "@/lib/theme";

export type IconName = ComponentProps<typeof Feather>["name"];

export function Icon({
  name,
  size = 18,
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
  title: { fontFamily: font.bold, fontSize: 28, lineHeight: 34 },
  heading: { fontFamily: font.bold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  strong: { fontFamily: font.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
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
}: {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  kind?: "main" | "quiet" | "danger";
  disabled?: boolean;
  busy?: boolean;
  /** The label is still read by screen readers */
  iconOnly?: boolean;
}) {
  const theme = useTheme();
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
        minHeight: 44,
        minWidth: 44,
        paddingHorizontal: iconOnly ? 10 : 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        borderRadius: 6,
        borderWidth: kind === "main" ? 0 : 1,
        borderColor: theme.line,
        backgroundColor: kind === "main" ? theme.action : theme.surface,
        opacity: inactive ? 0.5 : pressed ? 0.75 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        icon && <Icon name={icon} color={color} />
      )}
      {!iconOnly && (
        <Text kind="strong" style={{ color }} numberOfLines={1}>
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
  hint,
  error,
  style,
  ...props
}: TextInputProps & { label: string; hint?: string; error?: string }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Text kind="strong">{label}</Text>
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
            minHeight: 44,
            paddingHorizontal: 12,
            paddingVertical: 10,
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

export function NumberField({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  hint,
  ...props
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const change = (next: number) =>
    onChange(Math.min(max, Math.max(min, Math.round(next / step) * step)));
  return (
    <View style={{ gap: 4 }}>
      <Row gap={8} style={{ alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}>
          <Field
            {...props}
            keyboardType="number-pad"
            value={draft ?? String(value)}
            onChangeText={setDraft}
            onBlur={() => {
              const number = Number(draft);
              if (draft !== null && draft.trim() && Number.isFinite(number)) {
                change(number);
              }
              setDraft(null);
            }}
          />
        </View>
        <Button
          iconOnly
          icon="minus"
          label={`Less: ${props.label}`}
          disabled={value <= min}
          onPress={() => change(value - step)}
        />
        <Button
          iconOnly
          icon="plus"
          label={`More: ${props.label}`}
          disabled={value >= max}
          onPress={() => change(value + step)}
        />
      </Row>
      {hint && (
        <Text kind="small" tone="muted">
          {hint}
        </Text>
      )}
    </View>
  );
}

export interface Option<T extends string | number> {
  value: T;
  label: string;
}

/** A few options, all visible. */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 4 }}>
      {label && <Text kind="strong">{label}</Text>}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{
          flexDirection: "row",
          backgroundColor: theme.sunken,
          borderRadius: 6,
          borderWidth: 1,
          borderColor: theme.line,
          padding: 3,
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
                minHeight: 38,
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
  options,
  value,
  onChange,
  placeholder = "Choose one",
}: {
  label: string;
  options: Option<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  placeholder?: string;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const chosen = options.find((option) => option.value === value);
  return (
    <View style={{ gap: 4 }}>
      <Text kind="strong">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen?.label ?? placeholder}`}
        onPress={() => setOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 44,
          paddingHorizontal: 12,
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
      <Sheet title={label} open={open} onClose={() => setOpen(false)}>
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
                minHeight: 48,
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
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{
        flexDirection: "row",
        gap: 12,
        minHeight: 44,
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 4,
          borderWidth: 2,
          borderColor: theme.ink,
          backgroundColor: value ? theme.action : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {value && <Icon name="check" size={16} color={theme.onAction} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text kind="strong">{label}</Text>
        {hint && (
          <Text kind="small" tone="muted">
            {hint}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

export function Sheet({
  title,
  open,
  onClose,
  children,
  footer,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{ flex: 1, justifyContent: "flex-end", alignItems: "center" }}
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
            maxWidth: 640,
            maxHeight: "88%",
            backgroundColor: theme.surface,
            borderTopLeftRadius: 12,
            borderTopRightRadius: 12,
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
          <View style={{ flexShrink: 1 }}>{children}</View>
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
        gap: 10,
        padding: 12,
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
    <Panel style={{ paddingVertical: 32, alignItems: "flex-start" }}>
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
  subtitle,
  actions,
  children,
  footer,
  narrow,
}: {
  title: string;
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
          padding: 16,
          paddingTop: 16 + insets.top,
          paddingBottom: 32,
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: narrow ? 640 : 1360, gap: 16 }}>
          <Row wrap gap={12} style={{ justifyContent: "space-between" }}>
            <View style={{ flexShrink: 1 }}>
              <Text kind="title" accessibilityRole="header">
                {title}
              </Text>
              {subtitle && <Text tone="muted">{subtitle}</Text>}
            </View>
            {actions && <Row wrap>{actions}</Row>}
          </Row>
          {children}
        </View>
      </ScrollView>
      {footer}
    </View>
  );
}
