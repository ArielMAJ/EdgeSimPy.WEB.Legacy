import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type LayoutChangeEvent,
  PanResponder,
  Platform,
  type StyleProp,
  View,
  type ViewStyle,
} from "react-native";

export const MOVE_MS = 320;
const FADE_MS = 110;
/** Starts and ends slowly, so nothing jumps */
const EASING = Easing.bezier(0.4, 0, 0.2, 1);

let still = false;
AccessibilityInfo.isReduceMotionEnabled().then((value) => (still = value));
AccessibilityInfo.addEventListener(
  "reduceMotionChanged",
  (value) => (still = value)
);

export const go = (value: Animated.Value, toValue: number, duration: number) =>
  Animated.timing(value, {
    toValue,
    duration: still ? 0 : duration,
    easing: EASING,
    // Heights, positions in percentages and colours can't use it
    useNativeDriver: false,
  });

/** A number that goes smoothly to each new value. */
export function useSmooth(target: number): Animated.Value {
  const [value] = useState(() => new Animated.Value(target));
  useEffect(() => {
    const animation = go(value, target, MOVE_MS);
    animation.start();
    return () => animation.stop();
  }, [value, target]);
  return value;
}

/**
 * Opens and closes what is inside, and moves what is below little by little. While it
 * closes, it shows the last thing it had.
 */
export function Reveal({
  open,
  gap = 0,
  children,
}: {
  open: boolean;
  /** The gap of the parent, which must not be there while this is closed */
  gap?: number;
  children: ReactNode;
}) {
  const [progress] = useState(() => new Animated.Value(open ? 1 : 0));
  const [height, setHeight] = useState<number | null>(null);
  // Settled, nothing is cut and the height is free to change
  const [settled, setSettled] = useState(true);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    setSettled(false);
  }
  const last = useRef(children);
  useEffect(() => {
    if (open) last.current = children;
  }, [open, children]);

  const measured = height !== null;
  useEffect(() => {
    if (settled || !measured) return;
    const animation = go(progress, open ? 1 : 0, MOVE_MS);
    animation.start(({ finished }) => finished && setSettled(true));
    return () => animation.stop();
  }, [progress, open, settled, measured]);

  // Also not there for who uses a keyboard or a screen reader
  const present = open || !settled;
  return (
    <Animated.View
      style={
        settled && open
          ? undefined
          : {
              overflow: "hidden",
              height: measured
                ? progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, height],
                  })
                : 0,
              marginTop: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-gap, 0],
              }),
              opacity: progress,
            }
      }
      pointerEvents={open ? "auto" : "none"}
    >
      {present && (
        <View
          style={{ flexShrink: 0 }}
          onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
        >
          {open ? children : last.current}
        </View>
      )}
    </Animated.View>
  );
}

/** Changes a text, or what depends on it, by fading instead of replacing at once. */
export function Swap({
  text,
  children,
}: {
  text: string;
  children: (text: string) => ReactNode;
}) {
  const [opacity] = useState(() => new Animated.Value(1));
  const [shown, setShown] = useState(text);
  useEffect(() => {
    const animation =
      shown === text ? go(opacity, 1, FADE_MS * 2) : go(opacity, 0, FADE_MS);
    animation.start(({ finished }) => finished && setShown(text));
    return () => animation.stop();
  }, [opacity, shown, text]);
  return <Animated.View style={{ opacity }}>{children(shown)}</Animated.View>;
}

/** Less than this is a press of someone whose hand moved a little */
const DRAG_PX = 5;
/** Pixels per millisecond: a quick flick is enough, without going far */
const FLICK = 0.3;
/** How much of the way to the next option has to be passed. More than half, so that a
 * hand that shakes in the middle doesn't change it back and forth */
const THRESHOLD = 0.6;
/** Someone who only goes past an option on the way to another doesn't choose it */
const STAY_MS = 120;

/**
 * Options side by side with the same width, where the chosen one can also be dragged. It
 * changes while it is dragged, and not only at the end.
 * The parts go in what is around them, in the row with them, and in `Thumb`.
 */
export function useSlide({
  index,
  count,
  onChange,
}: {
  index: number;
  count: number;
  onChange: (index: number) => void;
}) {
  const [position] = useState(() => new Animated.Value(index));
  /** The one under the thumb while it is dragged */
  const [over, setOver] = useState<number | null>(null);
  const width = useRef(0);
  // On the web, letting go is also a click
  const dragged = useRef(false);
  // The drag goes on while these change, so it can't start again with each of them
  const latest = useRef({ index, count, onChange });
  useEffect(() => {
    latest.current = { index, count, onChange };
  });

  useEffect(() => {
    if (dragged.current) return;
    const animation = go(position, index, MOVE_MS);
    animation.start();
    return () => animation.stop();
  }, [position, index]);

  const [drag] = useState(() => {
    let from = 0;
    let near = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const inside = (place: number) =>
      Math.min(latest.current.count - 1, Math.max(0, place));
    const choose = (next: number) => {
      clearTimeout(timer);
      if (next !== latest.current.index) latest.current.onChange(next);
    };
    const letGo = (next: number) => {
      setOver(null);
      choose(next);
      go(position, next, MOVE_MS).start();
      setTimeout(() => (dragged.current = false));
    };
    const responder = PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
        Math.abs(dx) > DRAG_PX && Math.abs(dx) > Math.abs(dy),
      onPanResponderGrant: () => {
        dragged.current = true;
        from = near = latest.current.index;
        position.stopAnimation();
      },
      onPanResponderMove: (_, { dx }) => {
        const place = inside(
          from + dx / (width.current / latest.current.count || 1)
        );
        position.setValue(place);
        if (Math.abs(place - near) < THRESHOLD) return;
        near = Math.round(place);
        setOver(near);
        clearTimeout(timer);
        timer = setTimeout(choose, STAY_MS, near);
      },
      onPanResponderRelease: (_, { vx }) => {
        const flicked = Math.abs(vx) > FLICK && near === from;
        letGo(flicked ? inside(from + Math.sign(vx)) : near);
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: () => letGo(near),
    });
    return { handlers: responder.panHandlers, stop: () => clearTimeout(timer) };
  });
  useEffect(() => drag.stop, [drag]);

  return {
    position,
    /** The one that looks chosen now */
    shown: over ?? index,
    around: {
      ...drag.handlers,
      // Up and down still scrolls the page
      style: { touchAction: "pan-y", userSelect: "none" } as object,
    },
    row: {
      onLayout: ({ nativeEvent }: LayoutChangeEvent) =>
        (width.current = nativeEvent.layout.width),
    },
    /** Only when it was a press, and not the end of a drag */
    pressed: (then: () => void) => () => {
      if (!dragged.current) then();
    },
  };
}

/** For the name of an option, whose colour changes little by little. Only on the web. */
export const softColor = Platform.select({
  web: { transitionProperty: "color", transitionDuration: "250ms" } as object,
});

/** Behind the chosen one of some options with the same width. */
export function Thumb({
  position,
  count,
  style,
}: {
  position: Animated.Value;
  count: number;
  style: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          top: 0,
          bottom: 0,
          width: `${100 / count}%`,
          left: position.interpolate({
            inputRange: [0, count],
            outputRange: ["0%", "100%"],
          }),
        },
        style,
      ]}
    />
  );
}
