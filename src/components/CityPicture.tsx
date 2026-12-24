import { memo, useMemo } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { isCloud } from "@/lib/scenario/edit";
import {
  type Point,
  type Reference,
  type Scenario,
  itemsOf,
} from "@/lib/scenario/types";
import { RADIUS, useTheme } from "@/lib/theme";

const COLUMN = 30;
const ROW = 26;
const MARGIN = 20;
const MAX_USERS = 120;

/**
 * A scenario at a glance: its streets, servers and users. To look at only, as the map of
 * the editor is the one to press.
 */
export const CityPicture = memo(function CityPicture({
  scenario,
  height,
}: {
  /** Until it arrives, only its place is there */
  scenario?: Scenario;
  height: number;
}) {
  const theme = useTheme();
  const city = useMemo(() => (scenario ? draw(scenario) : null), [scenario]);
  return (
    <View
      aria-hidden
      style={{
        height,
        overflow: "hidden",
        borderRadius: RADIUS.control,
        backgroundColor: theme.ground,
      }}
    >
      {city && (
        <Svg width="100%" height="100%" viewBox={city.box}>
          {city.links.map(([from, to], index) => (
            <Line
              key={index}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={theme.line}
              strokeWidth={2}
            />
          ))}
          {city.users.map(({ x, y }, index) => (
            <Circle key={index} cx={x} cy={y} r={2.6} fill={theme.onTime} />
          ))}
          {city.servers.map(({ x, y }, index) => (
            <Rect
              key={index}
              x={x - 6}
              y={y - 6}
              width={12}
              height={12}
              rx={3}
              fill={theme.surface}
              stroke={theme.ink}
              strokeWidth={2}
            />
          ))}
        </Svg>
      )}
    </View>
  );
});

function draw(scenario: Scenario) {
  const servers = itemsOf(scenario, "EdgeServer");
  // The cloud is so far that the city would be a dot next to it
  const far = new Set(
    servers
      .filter(isCloud)
      .map((server) => String(server.attributes.coordinates))
  );
  const switches = itemsOf(scenario, "NetworkSwitch").filter(
    ({ attributes }) => !far.has(String(attributes.coordinates))
  );
  const points = switches.map(
    ({ attributes }) => attributes.coordinates as Point
  );
  if (!points.length) return null;
  const left = Math.min(...points.map(([x]) => x));
  const top = Math.min(...points.map(([, y]) => y));
  const place = ([x, y]: Point) => ({
    x: MARGIN + (x - left) * COLUMN,
    y: MARGIN + (y - top) * ROW,
  });
  const right = Math.max(...points.map((point) => place(point).x));
  const bottom = Math.max(...points.map((point) => place(point).y));
  const bySwitch = new Map(
    switches.map(({ attributes }) => [
      attributes.id,
      place(attributes.coordinates as Point),
    ])
  );
  const crowd = new Map<string, number>();
  return {
    box: `0 0 ${right + MARGIN} ${bottom + MARGIN}`,
    links: itemsOf(scenario, "NetworkLink").flatMap(({ relationships }) => {
      const [from, to] = ((relationships.nodes ?? []) as Reference[]).map(
        ({ id }) => bySwitch.get(id)
      );
      return from && to ? [[from, to] as const] : [];
    }),
    servers: servers
      .filter((server) => !isCloud(server))
      .map(({ attributes }) => place(attributes.coordinates as Point)),
    users: itemsOf(scenario, "User")
      .slice(0, MAX_USERS)
      .map(({ attributes }) => {
        const at = attributes.coordinates as Point;
        const before = crowd.get(String(at)) ?? 0;
        crowd.set(String(at), before + 1);
        const { x, y } = place(at);
        // Around the place, as many can be in the same one
        const angle = 1.2 + before * 2.4;
        return { x: x + 11 * Math.cos(angle), y: y + 11 * Math.sin(angle) };
      }),
  };
}
