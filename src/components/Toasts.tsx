import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/lib/api";
import { RADIUS, useControlHeight, useIsWide, useTheme } from "@/lib/theme";
import {
  type Toast,
  type ToastTone,
  timeToRead,
  toast,
  useToasts,
} from "@/lib/toasts";
import { go, isStill, MOVE_MS } from "./motion";
import { ToastLayer } from "./ToastLayer";
import { Icon, type IconName, Text } from "./ui";

const ICONS: Record<ToastTone, IconName> = {
  danger: "alert-circle",
  late: "alert-triangle",
  info: "info",
};
const GAP = 10;
/** How far one has to be dragged, or how fast, to go away */
const FAR = 90;
const FAST = 0.3;

/** Only on the web: a page can still scroll when a finger starts over one */
const dragSideways = Platform.select({
  web: { touchAction: "pan-y", userSelect: "none", cursor: "grab" } as object,
});

/** Shows how much time it still has. Only on the web. */
const { timeLine } = StyleSheet.create({
  timeLine: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    ...Platform.select({
      web: {
        transformOrigin: "left",
        animationKeyframes: [
          { from: { transform: "scaleX(1)" }, to: { transform: "scaleX(0)" } },
        ],
        animationTimingFunction: "linear",
        animationFillMode: "forwards",
      } as object,
    }),
  },
});

/** Someone in another tab didn't have the time to read it. */
function useIsLooking(): boolean {
  const [looking, setLooking] = useState(
    () => Platform.OS !== "web" || !document.hidden
  );
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const see = () => setLooking(!document.hidden);
    document.addEventListener("visibilitychange", see);
    return () => document.removeEventListener("visibilitychange", see);
  }, []);
  return looking;
}

function One({ shown }: { shown: Toast }) {
  const { id, text, tone, times, leaving } = shown;
  const { t } = useTranslation();
  const theme = useTheme();
  const size = useControlHeight();
  const looking = useIsLooking();
  const [height, setHeight] = useState<number | null>(null);
  const [closed, setClosed] = useState(false);
  const open = !closed && !leaving;
  const [held, setHeld] = useState(false);
  const [presence] = useState(() => new Animated.Value(0));
  const [side] = useState(() => new Animated.Value(0));
  const total = timeToRead(text);
  const left = useRef({ times, ms: total });

  const measured = height !== null;
  useEffect(() => {
    if (!measured) {
      if (!open) toast.remove(id);
      return;
    }
    const animation = go(presence, open ? 1 : 0, MOVE_MS);
    animation.start(({ finished }) => {
      if (finished && !open) toast.remove(id);
    });
    return () => animation.stop();
  }, [presence, open, measured, id]);

  useEffect(() => {
    // Shown again, so it starts again
    if (left.current.times !== times) {
      left.current = { times, ms: total };
      setClosed(false);
      side.setValue(0);
    }
    if (held || !looking) return;
    const { ms } = left.current;
    const since = Date.now();
    const timer = setTimeout(() => setClosed(true), ms);
    return () => {
      clearTimeout(timer);
      left.current.ms = Math.max(0, ms - (Date.now() - since));
    };
  }, [held, looking, times, total, side]);

  const [drag] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy),
      onPanResponderGrant: () => setHeld(true),
      onPanResponderMove: (_, { dx }) => side.setValue(dx),
      onPanResponderRelease: (_, { dx, vx }) => {
        setHeld(false);
        const goes = Math.abs(dx) > FAR || (Math.abs(vx) > FAST && dx * vx > 0);
        go(side, goes ? Math.sign(dx) * 420 : 0, MOVE_MS).start();
        if (goes) setClosed(true);
      },
      onPanResponderTerminate: () => {
        setHeld(false);
        go(side, 0, MOVE_MS).start();
      },
    })
  );

  const color = tone === "info" ? theme.accent : theme[tone];
  return (
    <Animated.View
      style={{
        // The ones below move to its place little by little
        height: measured
          ? presence.interpolate({
              inputRange: [0, 1],
              outputRange: [0, height + GAP],
            })
          : 0,
        opacity: presence,
        transform: [
          {
            translateY: presence.interpolate({
              inputRange: [0, 1],
              outputRange: [-18, 0],
            }),
          },
          { translateX: side },
        ],
      }}
      pointerEvents={open ? "box-none" : "none"}
      {...drag.panHandlers}
    >
      <Pressable
        focusable={false}
        role={tone === "info" ? "status" : "alert"}
        accessibilityLiveRegion={tone === "info" ? "polite" : "assertive"}
        onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
        onHoverIn={() => setHeld(true)}
        onHoverOut={() => setHeld(false)}
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            borderRadius: RADIUS.panel,
            backgroundColor: theme.surface,
            boxShadow: "0 10px 30px #0D192433, 0 2px 6px #0D19241F",
          } as ViewStyle,
          dragSideways,
        ]}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            paddingVertical: 12,
            paddingLeft: 12,
            paddingRight: 6,
            borderRadius: RADIUS.panel,
            borderWidth: 1,
            borderColor: theme.line,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: `${color}1F`,
            }}
          >
            <Icon name={ICONS[tone]} color={color} size={18} />
          </View>
          <Text style={{ flex: 1, lineHeight: 20 }}>{text}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("common.dismiss")}
            onPress={() => setClosed(true)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            style={({ pressed }) => ({
              width: size,
              height: size,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: RADIUS.control,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Icon name="x" color={theme.muted} />
          </Pressable>
          {Platform.OS === "web" && !isStill() && (
            <View
              key={times}
              style={[
                timeLine,
                {
                  backgroundColor: color,
                  animationDuration: `${total}ms`,
                  animationPlayState: held || !looking ? "paused" : "running",
                } as ViewStyle,
              ]}
            />
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Where they appear: at the top, as what is pressed and written is mostly below. */
export function Toasts() {
  const all = useToasts();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  if (all.length === 0) return null;
  return (
    <ToastLayer
      style={
        wide
          ? { top: 20 + insets.top, right: 20, width: 380 }
          : { top: 12 + insets.top, left: 12, right: 12 }
      }
    >
      {all.map((one) => (
        <One key={one.id} shown={one} />
      ))}
    </ToastLayer>
  );
}

/** Tells that what was asked for with a press didn't work. */
export function Failed({
  error,
  tone = "danger",
}: {
  error?: Error | null;
  tone?: ToastTone;
}) {
  useEffect(() => {
    // The page to log in says it better
    if (
      !error ||
      (error instanceof ApiError && error.code === "UNAUTHENTICATED")
    )
      return;
    toast.show(error.message, tone);
    // When it is tried again, or the form is gone
    return () => toast.hide(error.message);
  }, [error, tone]);
  return null;
}
