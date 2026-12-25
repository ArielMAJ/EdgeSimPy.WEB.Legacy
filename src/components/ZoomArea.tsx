import {
  type ComponentRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Animated, PanResponder, View } from "react-native";
import { MOVE_MS, go } from "./motion";
import { Button } from "./ui";

const MAX_SCALE = 2.5;
const STEP = 1.5;
/** So that a tap with a shaky hand is still a tap */
const DRAG_PX = 6;

interface Place {
  x: number;
  y: number;
}
interface Spot extends Place {
  scale: number;
}

/**
 * A window to something bigger, such as the map of a city on a phone. It begins with
 * everything in sight. Two fingers or the buttons bring it closer, and one finger moves
 * it, but only when it is closer: until then it scrolls the page.
 */
export function ZoomArea({
  width,
  height,
  content,
  focus,
  children,
}: {
  /** Of the window */
  width: number;
  height: number;
  /** Size of what is inside, when it is neither closer nor farther */
  content: { width: number; height: number };
  /** Goes there each time it changes */
  focus?: Place | null;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const fit = Math.min(width / content.width, height / content.height, 1);
  const frame = useRef<ComponentRef<typeof View>>(null);
  const [scale] = useState(() => new Animated.Value(fit));
  const [x] = useState(() => new Animated.Value(0));
  const [y] = useState(() => new Animated.Value(0));
  const [isClose, setIsClose] = useState(false);
  const spot = useRef<Spot>({ x: 0, y: 0, scale: fit });
  const latest = useRef({ width, height, content, fit });

  const [move] = useState(() => {
    /** Without empty space at the sides, and centred when it is smaller */
    const inside = (next: Spot): Spot => {
      const now = latest.current;
      const zoom = Math.min(MAX_SCALE, Math.max(now.fit, next.scale));
      const along = (at: number, window: number, size: number) =>
        size * zoom <= window
          ? (window - size * zoom) / 2
          : Math.min(0, Math.max(window - size * zoom, at));
      return {
        scale: zoom,
        x: along(next.x, now.width, now.content.width),
        y: along(next.y, now.height, now.content.height),
      };
    };
    const to = (next: Spot, smoothly: boolean) => {
      const goal = inside(next);
      spot.current = goal;
      setIsClose(goal.scale > latest.current.fit * 1.01);
      if (smoothly) {
        Animated.parallel([
          go(scale, goal.scale, MOVE_MS),
          go(x, goal.x, MOVE_MS),
          go(y, goal.y, MOVE_MS),
        ]).start();
      } else {
        scale.setValue(goal.scale);
        x.setValue(goal.x);
        y.setValue(goal.y);
      }
    };
    /** Keeps what is under a point of the window where it is */
    const zoom = (from: Spot, next: number, at: Place, smoothly: boolean) => {
      const limited = inside({ ...from, scale: next }).scale;
      const ratio = limited / from.scale;
      to(
        {
          scale: limited,
          x: at.x - (at.x - from.x) * ratio,
          y: at.y - (at.y - from.y) * ratio,
        },
        smoothly
      );
    };
    return { to, zoom };
  });

  useEffect(() => {
    latest.current = { width, height, content, fit };
    move.to({ x: 0, y: 0, scale: fit }, false);
    // Only when the sizes change, and not with each change in the city
  }, [move, width, height, content.width, content.height, fit]); // eslint-disable-line react-hooks/exhaustive-deps

  const focusX = focus?.x;
  const focusY = focus?.y;
  useEffect(() => {
    if (focusX === undefined || focusY === undefined) return;
    const now = latest.current;
    const next = Math.max(spot.current.scale, 1);
    move.to(
      {
        scale: next,
        x: now.width / 2 - focusX * next,
        // Above the middle, as a sheet can open below
        y: now.height / 3 - focusY * next,
      },
      true
    );
  }, [move, focusX, focusY]);

  const [drag] = useState(() => {
    let from: Spot = spot.current;
    let start: Place & { distance: number } = { x: 0, y: 0, distance: 0 };
    let fingers = 0;
    let origin: Place = { x: 0, y: 0 };
    const read = (touches: { pageX: number; pageY: number }[]) => {
      const [a, b = a] = touches;
      return {
        x: (a.pageX + b.pageX) / 2 - origin.x,
        y: (a.pageY + b.pageY) / 2 - origin.y,
        distance: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
      };
    };
    const begin = (touches: { pageX: number; pageY: number }[]) => {
      fingers = touches.length;
      from = spot.current;
      start = read(touches);
    };
    const measure = () => {
      frame.current?.measure((_x, _y, _w, _h, pageX, pageY) => {
        origin = { x: pageX, y: pageY };
      });
      return false;
    };
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: measure,
      onMoveShouldSetPanResponderCapture: ({ nativeEvent }, { dx, dy }) =>
        nativeEvent.touches.length > 1 ||
        (spot.current.scale > latest.current.fit * 1.01 &&
          Math.hypot(dx, dy) > DRAG_PX),
      onPanResponderGrant: ({ nativeEvent }) => begin(touchesOf(nativeEvent)),
      onPanResponderMove: ({ nativeEvent }) => {
        const touches = touchesOf(nativeEvent);
        // Another finger arrived or left, so it goes on from here
        if (touches.length !== fingers) begin(touches);
        const now = read(touches);
        if (fingers > 1 && start.distance > 0) {
          const next = (from.scale * now.distance) / start.distance;
          const moved = {
            scale: from.scale,
            x: from.x + now.x - start.x,
            y: from.y + now.y - start.y,
          };
          move.zoom(moved, next, now, false);
        } else {
          move.to(
            {
              scale: from.scale,
              x: from.x + now.x - start.x,
              y: from.y + now.y - start.y,
            },
            false
          );
        }
      },
      onPanResponderTerminationRequest: () => false,
    }).panHandlers;
  });

  const middle = { x: width / 2, y: height / 2 };
  const press = (times: number) => () =>
    move.zoom(spot.current, spot.current.scale * times, middle, true);
  return (
    <View
      ref={frame}
      {...drag}
      style={
        {
          width,
          height,
          overflow: "hidden",
          touchAction: isClose ? "none" : "pan-y",
          userSelect: "none",
        } as object
      }
    >
      <Animated.View
        style={{
          width: content.width,
          height: content.height,
          transformOrigin: "0 0",
          transform: [{ translateX: x }, { translateY: y }, { scale }],
        }}
      >
        {children}
      </Animated.View>
      <View style={{ position: "absolute", right: 0, bottom: 0, gap: 6 }}>
        {isClose && (
          <Button
            iconOnly
            icon="maximize"
            label={t("zoom.all")}
            onPress={() => move.to({ x: 0, y: 0, scale: 0 }, true)}
          />
        )}
        <Button
          iconOnly
          icon="zoom-in"
          label={t("zoom.closer")}
          onPress={press(STEP)}
        />
        <Button
          iconOnly
          icon="zoom-out"
          label={t("zoom.farther")}
          disabled={!isClose}
          onPress={press(1 / STEP)}
        />
      </View>
    </View>
  );
}

/** A mouse has none, and it is like one finger */
const touchesOf = (event: {
  touches: readonly { pageX: number; pageY: number }[];
  pageX: number;
  pageY: number;
}) =>
  event.touches?.length
    ? [...event.touches].slice(0, 2)
    : [{ pageX: event.pageX, pageY: event.pageY }];
