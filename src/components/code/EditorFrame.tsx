import {
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  PanResponder,
  Platform,
  Pressable,
  View,
  type ViewStyle,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Swap } from "@/components/motion";
import { Button, Icon, Row, Text } from "@/components/ui";
import { format } from "@/lib/algorithms/ruff";
import { settings } from "@/lib/settings-storage";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";
import { CodeEditor } from "./CodeEditor";
import { ProblemList } from "./ProblemList";
import type { EditorHandle } from "./types";
import { useProblems } from "./useProblems";
import { toast } from "@/lib/toasts";

const LEAST = 240;
const STEP = 60;
const IN_BROWSER = Platform.OS === "web";

/** The height that was chosen in this device, or the best one for the screen. */
function useHeight(best: number) {
  const wide = useIsWide();
  const key = `edgesimpy.editor-height.${wide ? "wide" : "phone"}`;
  const [chosen, setChosen] = useState<number | null>(null);
  useEffect(() => {
    settings
      .read(key)
      .then((text) => setChosen(Number(text) || null))
      .catch(() => null);
  }, [key]);
  return {
    height: chosen ?? best,
    change: (next: number) => setChosen(Math.max(LEAST, Math.round(next))),
    save: (next: number | null) => {
      const height = next && Math.max(LEAST, Math.round(next));
      setChosen(height);
      settings.save(key, height ? String(height) : "").catch(() => null);
    },
  };
}

/** What is left of the screen, also while the keyboard of a phone is over it. */
function useVisible(active: boolean) {
  const [visible, setVisible] = useState<{ top: number; height: number }>();
  useEffect(() => {
    const view = IN_BROWSER && active ? window.visualViewport : null;
    if (!view) return;
    const read = () => setVisible({ top: view.offsetTop, height: view.height });
    read();
    view.addEventListener("resize", read);
    view.addEventListener("scroll", read);
    return () => {
      view.removeEventListener("resize", read);
      view.removeEventListener("scroll", read);
    };
  }, [active]);
  return active ? visible : undefined;
}

/**
 * The code and what is around it, like in an IDE. Its height can be changed by dragging
 * the bar below it, and it can cover the whole screen.
 */
export function EditorFrame({
  ref,
  initial,
  code,
  onChange,
  status,
  readOnly = false,
  canSave,
  saveLabel,
  onSave,
  onRun,
}: {
  ref: RefObject<EditorHandle | null>;
  /** What it starts with */
  initial: string;
  code: string;
  onChange: (code: string) => void;
  /** Next to the name of the file */
  status: ReactNode;
  readOnly?: boolean;
  canSave: boolean;
  /** When it isn't a new version that is saved */
  saveLabel?: string;
  onSave: () => void;
  onRun: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const [position, setPosition] = useState({ line: 1, column: 1 });
  /** What pressing Format did, for a moment */
  const [tidied, setTidied] = useState<"formatted" | "alreadyTidy" | null>(
    null
  );
  useEffect(() => {
    if (!tidied) return;
    const timer = setTimeout(() => setTidied(null), 2500);
    return () => clearTimeout(timer);
  }, [tidied]);
  const [showsProblems, setShowsProblems] = useState(wide);
  const [isFull, setIsFull] = useState(false);
  const visible = useVisible(isFull);
  const size = useHeight(Math.max(460, screen.height - (wide ? 250 : 190)));
  const problems = useProblems(code, !readOnly);
  const errors = problems.filter(({ severity }) => severity === "error").length;
  const problemsLabel = problems.length
    ? t("algorithms.problem", { count: problems.length })
    : t("algorithms.noProblems");

  const tidy = async () => {
    if (readOnly) return;
    try {
      const next = await format(code);
      setTidied(next === code ? "alreadyTidy" : "formatted");
      ref.current?.setCode(next);
    } catch {
      setTidied(null);
      toast.show(t("algorithms.cantFormat"), "late");
    }
  };
  const shortcuts = useRef({ onSave, onRun });
  useEffect(() => {
    shortcuts.current = { onSave, onRun };
  });
  // Also when the editor doesn't have the focus, such as after pressing a button
  useEffect(() => {
    if (!IN_BROWSER) return;
    const listen = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") setIsFull(false);
      if (!(event.ctrlKey || event.metaKey)) return;
      const action = { s: "onSave", Enter: "onRun" }[event.key] as
        "onSave" | "onRun" | undefined;
      if (!action) return;
      event.preventDefault();
      shortcuts.current[action]();
    };
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, []);

  const covering = {
    position: "fixed",
    zIndex: 10,
    top: visible?.top ?? 0,
    left: 0,
    right: 0,
    height: visible?.height ?? "100%",
    paddingTop: insets.top,
    borderRadius: 0,
    borderWidth: 0,
  } as unknown as ViewStyle;

  return (
    <>
      <View
        style={[
          {
            height: size.height,
            overflow: "hidden",
            borderRadius: RADIUS.panel,
            borderWidth: 1,
            borderColor: theme.edge,
            backgroundColor: theme.surface,
          },
          isFull && covering,
        ]}
      >
        <Row
          style={{
            padding: 8,
            paddingLeft: 14,
            borderBottomWidth: 1,
            borderColor: theme.edge,
          }}
        >
          {wide ? (
            <>
              <Icon name="file-text" size={14} color={theme.muted} />
              <Text kind="strong" numberOfLines={1} style={{ flex: 1 }}>
                {"algorithm.py  "}
                {status}
              </Text>
            </>
          ) : (
            <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
              <Swap text={tidied ? t(`algorithms.${tidied}`) : ""}>
                {(shown) => (
                  <Text kind="small" tone="muted">
                    {shown}
                  </Text>
                )}
              </Swap>
            </View>
          )}
          {!readOnly && (
            <>
              <Button
                iconOnly={!wide}
                label={t(`algorithms.${tidied ?? "format"}`)}
                faces={[
                  { label: t("algorithms.format"), icon: "align-left" },
                  { label: t("algorithms.formatted"), icon: "check" },
                  { label: t("algorithms.alreadyTidy"), icon: "check" },
                ]}
                onPress={tidy}
              />
              <Button
                iconOnly={!wide}
                icon="save"
                label={saveLabel ?? t("algorithms.save")}
                disabled={!canSave}
                onPress={onSave}
              />
            </>
          )}
          {IN_BROWSER && (
            <Button
              iconOnly
              icon={isFull ? "minimize-2" : "maximize-2"}
              label={t(isFull ? "algorithms.smaller" : "algorithms.bigger")}
              onPress={() => setIsFull(!isFull)}
            />
          )}
          <Button
            kind="main"
            icon="play"
            label={t("algorithms.simulate")}
            disabled={errors > 0}
            onPress={onRun}
          />
        </Row>
        <View style={{ flex: 1, minHeight: 0 }}>
          <CodeEditor
            ref={ref}
            initial={initial}
            label={t("algorithms.code")}
            readOnly={readOnly}
            problems={readOnly ? undefined : problems}
            onChange={onChange}
            onMove={setPosition}
            onSave={onSave}
            onRun={onRun}
            onFormat={tidy}
          />
        </View>
        {!readOnly && showsProblems && problems.length > 0 && (
          <ProblemList
            problems={problems}
            onOpen={(problem) =>
              ref.current?.goTo(problem.line, problem.column)
            }
          />
        )}
        <Row
          gap={16}
          style={{
            paddingHorizontal: 14,
            minHeight: 30,
            borderTopWidth: 1,
            borderColor: theme.edge,
            backgroundColor: theme.sunken,
          }}
        >
          {!readOnly && (
            <Pressable
              accessibilityRole="button"
              aria-label={problemsLabel}
              aria-expanded={showsProblems}
              onPress={() => setShowsProblems(!showsProblems)}
              style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <Icon
                name={
                  errors
                    ? "x-circle"
                    : problems.length
                      ? "alert-triangle"
                      : "check-circle"
                }
                size={13}
                color={errors ? theme.danger : theme.muted}
              />
              <Text kind="small" tone={errors ? "danger" : "muted"}>
                {problemsLabel}
              </Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          {wide ? (
            <>
              <Text kind="small" tone="muted" numberOfLines={1}>
                {t("algorithms.position", { ...position })}
              </Text>
              <Text kind="small" tone="muted">
                Python 3.12
              </Text>
            </>
          ) : (
            status
          )}
        </Row>
      </View>
      {!isFull && (
        <Grip
          height={size.height}
          onChange={size.change}
          onEnd={size.save}
          label={t("algorithms.height")}
        />
      )}
      {wide && !readOnly && (
        <Text kind="small" tone="muted">
          {t("algorithms.shortcuts")}
        </Text>
      )}
    </>
  );
}

/** Below the editor. Pressing it twice goes back to the height for the screen. */
function Grip({
  height,
  label,
  onChange,
  onEnd,
}: {
  height: number;
  label: string;
  onChange: (height: number) => void;
  onEnd: (height: number | null) => void;
}) {
  const theme = useTheme();
  const [held, setHeld] = useState(false);
  const latest = useRef({ height, onChange, onEnd });
  useEffect(() => {
    latest.current = { height, onChange, onEnd };
  });
  const [pan] = useState(() => {
    let from = 0;
    let pressed = 0;
    const end = (moved: number) => {
      setHeld(false);
      if (Math.abs(moved) > 3) return latest.current.onEnd(from + moved);
      if (Date.now() - pressed < 400) latest.current.onEnd(null);
      pressed = Date.now();
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        from = latest.current.height;
        setHeld(true);
      },
      onPanResponderMove: (_, { dy }) => latest.current.onChange(from + dy),
      onPanResponderRelease: (_, { dy }) => end(dy),
      onPanResponderTerminate: (_, { dy }) => end(dy),
    });
  });
  const keys = {
    onKeyDown: (event: KeyboardEvent) => {
      const change = { ArrowUp: -STEP, ArrowDown: STEP }[event.key];
      if (!change) return;
      event.preventDefault();
      onEnd(height + change);
    },
  };
  return (
    <View
      {...pan.panHandlers}
      {...(IN_BROWSER && (keys as object))}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={height}
      aria-valuemin={LEAST}
      style={
        {
          height: 26,
          marginTop: -14,
          alignItems: "center",
          justifyContent: "center",
          cursor: "ns-resize",
          touchAction: "none",
          userSelect: "none",
        } as unknown as ViewStyle
      }
    >
      <View
        style={{
          width: held ? 76 : 56,
          height: 5,
          borderRadius: 3,
          backgroundColor: held ? theme.accent : theme.line,
        }}
      />
    </View>
  );
}
