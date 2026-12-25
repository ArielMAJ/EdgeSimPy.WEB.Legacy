import { useFocusEffect } from "expo-router";
import { memo, useCallback, useMemo, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import { MOVE_TAKES, type Person, type Spot, buildCity, walk } from "./city";

/** The same at day and at night, as the city is always on a dark background. */
export const NIGHT = {
  ground: "#132A3E",
  cell: "#1E3C55",
  /** A cell under the mouse */
  raised: "#2A4F6E",
  text: "#FFFFFF",
  quiet: "#B4C6D4",
  onTime: "#5BA3F5",
  late: "#FF7B3F",
  server: "#E8F0F6",
};

const SERVER = 24;
const FRAME_MS = 33;
/** A moment in which some people are already far, for who prefers no motion */
const STILL = 14;

const between = (from: Spot, to: Spot, share: number): Spot => ({
  x: from.x + (to.x - from.x) * share,
  y: from.y + (to.y - from.y) * share,
});

/**
 * What the app is about: people walk through a city, and when they are too far from
 * their server, their service moves to a closer one.
 */
export function LiveCity({ width, height }: { width: number; height: number }) {
  const city = useMemo(() => buildCity(width, height), [width, height]);
  const [now, setNow] = useState<{ time: number; people: Person[] } | null>(
    null
  );

  useFocusEffect(
    useCallback(() => {
      let frame = 0;
      let left = false;
      let people = walk(city, STILL, null);
      setNow({ time: STILL, people });
      AccessibilityInfo.isReduceMotionEnabled().then((still) => {
        if (left || still) return;
        const start = performance.now();
        let drawn = start;
        const draw = (at: number) => {
          frame = requestAnimationFrame(draw);
          if (at - drawn < FRAME_MS) return;
          drawn = at;
          const time = STILL + (at - start) / 1000;
          people = walk(city, time, people);
          setNow({ time, people });
        };
        frame = requestAnimationFrame(draw);
      });
      return () => {
        left = true;
        cancelAnimationFrame(frame);
      };
    }, [city])
  );

  // While the size changes, the people are still the ones of the city before
  const people = now?.people.filter(({ server }) => city.servers[server]) ?? [];
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}
    >
      <Svg width={width} height={height}>
        <Cells cells={city.cells} />
        {people.map(({ server, move, late, ...at }, index) => {
          const target = city.servers[move ? move.from : server] ?? at;
          return (
            <Line
              key={index}
              x1={at.x}
              y1={at.y}
              x2={target.x}
              y2={target.y}
              stroke={late ? NIGHT.late : NIGHT.onTime}
              strokeOpacity={late ? 0.9 : 0.45}
              strokeWidth={late ? 2 : 1.5}
            />
          );
        })}
        {city.servers.map(({ x, y }) => (
          <Rect
            key={`${x} ${y}`}
            x={x - SERVER / 2}
            y={y - SERVER / 2}
            width={SERVER}
            height={SERVER}
            rx={6}
            fill={NIGHT.server}
          />
        ))}
        {people.map(({ x, y, late }, index) => (
          <Circle
            key={index}
            cx={x}
            cy={y}
            r={4.5}
            fill={late ? NIGHT.late : NIGHT.onTime}
          />
        ))}
        {people.map(({ server, move }, index) => {
          const from = move && city.servers[move.from];
          if (!move || !from || !now) return null;
          const share = Math.min(1, (now.time - move.start) / MOVE_TAKES);
          const { x, y } = between(
            from,
            city.servers[server],
            share * share * (3 - 2 * share)
          );
          return (
            <Rect
              key={index}
              x={x - 6}
              y={y - 6}
              width={12}
              height={12}
              rx={3}
              fill={NIGHT.late}
              stroke={NIGHT.ground}
              strokeWidth={2}
            />
          );
        })}
        <Defs>
          <LinearGradient id="below" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.52" stopColor={NIGHT.ground} stopOpacity="0" />
            <Stop offset="0.74" stopColor={NIGHT.ground} stopOpacity="0.94" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#below)" />
      </Svg>
    </View>
  );
}

const Cells = memo(function Cells({ cells }: { cells: string[] }) {
  return (
    <Path d={cells.join("")} fill="none" stroke={NIGHT.cell} strokeWidth={1} />
  );
});
