import { useTranslation } from "react-i18next";
import { memo, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from "react-native-svg";
import { type Point, samePoint } from "@/lib/scenario/types";
import { counted } from "@/lib/format";
import { font, useTheme } from "@/lib/theme";
import type { Outcome, Related, Selection } from "@/lib/trace";

export interface MapPlace {
  /** Id of the network switch */
  id: number;
  at: Point;
}

export interface MapServer {
  id: number;
  at: Point;
  cloud: boolean;
  switch: number | null;
  /** Used share of its CPU */
  use: number;
}

export interface MapUser {
  id: number;
  at: Point;
  outcome: Outcome;
}

export interface MapMove {
  from: number | null;
  to: number;
}

interface CityMapProps {
  places: MapPlace[];
  links: { id: number; between: [number, number] }[];
  servers: MapServer[];
  users: MapUser[];
  moves?: MapMove[];
  selection?: Selection | null;
  related?: Related | null;
  onSelect?: (selection: Selection | null) => void;
  chosenPlace?: Point | null;
  onChoosePlace?: (at: Point) => void;
  /** To fit in this height, as long as the places don't get too close */
  height?: number;
}

const SERVER = 28;
const CLOUD_WIDTH = 68;
const USER = 4.5;
const MARGIN = 44;
/** Smallest distance between two neighbouring columns */
const MIN_COLUMN = 34;
const MIN_ROW = 58;
/** Room for the users of the last row */
const BELOW = 56;
const MAX_USERS_DRAWN = 40;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * The network as a map: places and their links, servers filled by how busy they are,
 * and a dot per user coloured by how they are being served. The cloud is far away, so
 * it sits above the city instead of stretching the map.
 */
export const CityMap = memo(function CityMap({
  places,
  links,
  servers,
  users,
  moves = [],
  selection,
  related,
  onSelect,
  chosenPlace,
  onChoosePlace,
  height,
}: CityMapProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [available, setAvailable] = useState(0);

  const layout = useMemo(
    () => (available ? createLayout(places, servers, available, height) : null),
    [places, servers, available, height]
  );

  const crowds = useMemo(() => {
    const byPlace = new Map<string, MapUser[]>();
    for (const user of users) {
      const key = String(user.at);
      byPlace.set(key, [...(byPlace.get(key) ?? []), user]);
    }
    return [...byPlace.values()];
  }, [users]);

  const outcomeColor: Record<Outcome, string> = {
    onTime: theme.onTime,
    late: theme.late,
    waiting: theme.surface,
    idle: theme.line,
  };
  const faded = (kind: "servers" | "users", id: number) =>
    related && !related[kind].has(id) ? 0.22 : 1;

  return (
    <View onLayout={(event) => setAvailable(event.nativeEvent.layout.width)}>
      {layout && (
        <ScrollView horizontal contentContainerStyle={{ minWidth: "100%" }}>
          <Svg
            width={layout.width}
            height={layout.height}
            accessibilityLabel={t("viewer.mapLabel", {
              servers: counted(servers.length, "server"),
              users: counted(users.length, "user"),
            })}
          >
            {/* On the map itself it would also get the presses on servers and users */}
            <Rect
              width={layout.width}
              height={layout.height}
              fill="transparent"
              onPress={() => onSelect?.(null)}
            />
            {links.map((link) => {
              const from = layout.ofSwitch(link.between[0]);
              const to = layout.ofSwitch(link.between[1]);
              if (!from || !to) return null;
              const toCloud = layout.isCloudSwitch(link.between);
              return (
                <Line
                  key={link.id}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={theme.line}
                  strokeWidth={3}
                  strokeDasharray={toCloud ? "3 7" : undefined}
                  strokeLinecap="round"
                />
              );
            })}

            {related?.paths.map((path, index) => {
              const points = path
                .map(layout.ofSwitch)
                .filter((point) => point !== undefined);
              return points.length > 1 ? (
                <Path
                  key={index}
                  d={`M${points.map(({ x, y }) => `${x} ${y}`).join("L")}`}
                  stroke={theme.highlight}
                  strokeWidth={5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : null;
            })}

            {layout.cityPlaces.map((place) => {
              const { x, y } = layout.of(place.at);
              const chosen = String(chosenPlace) === String(place.at);
              // It would show through a server that is faded
              const hidden = servers.some(
                ({ at, cloud }) => !cloud && samePoint(at, place.at)
              );
              return (
                <G
                  key={place.id}
                  onPress={onChoosePlace && (() => onChoosePlace(place.at))}
                >
                  {onChoosePlace && (
                    <Circle cx={x} cy={y} r={24} fill="transparent" />
                  )}
                  {!hidden && (
                    <Circle
                      cx={x}
                      cy={y}
                      r={chosen ? 9 : 5}
                      fill={chosen ? theme.highlight : theme.surface}
                      stroke={chosen ? theme.ink : theme.waiting}
                      strokeWidth={2.5}
                    />
                  )}
                </G>
              );
            })}

            {moves.map((move, index) => {
              const to = layout.ofServer(move.to);
              const from =
                move.from !== null ? layout.ofServer(move.from) : undefined;
              if (!to) return null;
              if (!from) {
                const cloud = servers.some(
                  ({ id, cloud }) => cloud && id === move.to
                );
                const width = (cloud ? CLOUD_WIDTH : SERVER) + 10;
                return (
                  <Rect
                    key={index}
                    x={to.x - width / 2}
                    y={to.y - SERVER / 2 - 5}
                    width={width}
                    height={SERVER + 10}
                    rx={cloud ? SERVER / 2 + 5 : 8}
                    fill="none"
                    stroke={theme.ink}
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />
                );
              }
              return (
                <Path
                  key={index}
                  d={arrow(from, to)}
                  stroke={theme.ink}
                  strokeWidth={2}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {servers.map((server) => {
              const { x, y } = layout.ofServer(server.id)!;
              const chosen =
                selection?.kind === "server" && selection.id === server.id;
              const level = Math.min(1, Math.max(0, server.use));
              const width = server.cloud ? CLOUD_WIDTH : SERVER;
              const inside = SERVER - 4;
              return (
                <G
                  key={server.id}
                  opacity={faded("servers", server.id)}
                  onPress={
                    onSelect &&
                    (() => onSelect({ kind: "server", id: server.id }))
                  }
                  accessibilityLabel={t("viewer.busy", {
                    id: server.id,
                    share: `${Math.round(server.use * 100)}%`,
                  })}
                >
                  <Rect
                    x={x - width / 2}
                    y={y - SERVER / 2}
                    width={width}
                    height={SERVER}
                    rx={server.cloud ? SERVER / 2 : 5}
                    fill={theme.surface}
                    stroke={chosen ? theme.highlight : theme.ink}
                    strokeWidth={chosen ? 4 : 2}
                  />
                  {!server.cloud && level > 0 && (
                    <Rect
                      x={x - inside / 2}
                      y={y + inside / 2 - inside * level}
                      width={inside}
                      height={inside * level}
                      rx={3}
                      fill={theme.waiting}
                      opacity={0.45}
                    />
                  )}
                  <SvgText
                    x={x}
                    y={y + 4.5}
                    fontSize={13}
                    fontFamily={font.bold}
                    fill={theme.ink}
                    textAnchor="middle"
                  >
                    {server.cloud
                      ? t("viewer.cloud", { id: server.id })
                      : server.id}
                  </SvgText>
                </G>
              );
            })}

            {crowds.map((crowd) => {
              const center = layout.of(crowd[0].at);
              const hidden = crowd.length - MAX_USERS_DRAWN;
              // The one being followed is never among the ones left out
              const isFollowed = ({ id }: MapUser) =>
                selection?.kind === "user" && selection.id === id;
              const drawn =
                hidden > 0
                  ? [
                      ...crowd.filter(isFollowed),
                      ...crowd.filter((user) => !isFollowed(user)),
                    ].slice(0, MAX_USERS_DRAWN)
                  : crowd;
              return (
                <G key={String(crowd[0].at)}>
                  {drawn.map((user, index) => {
                    const distance = USER * 2.5 * Math.sqrt(index);
                    const angle = index * GOLDEN_ANGLE;
                    const chosen =
                      selection?.kind === "user" && selection.id === user.id;
                    const x = center.x + distance * Math.cos(angle);
                    const y =
                      center.y +
                      layout.crowdOffset +
                      distance * Math.sin(angle);
                    return (
                      <G
                        key={user.id}
                        opacity={faded("users", user.id)}
                        onPress={
                          onSelect &&
                          (() => onSelect({ kind: "user", id: user.id }))
                        }
                      >
                        <Circle
                          cx={x}
                          cy={y}
                          r={USER * 1.8}
                          fill="transparent"
                        />
                        <Circle
                          cx={x}
                          cy={y}
                          r={chosen ? USER + 2.5 : USER}
                          fill={outcomeColor[user.outcome]}
                          stroke={
                            chosen
                              ? theme.highlight
                              : user.outcome === "waiting"
                                ? theme.waiting
                                : theme.surface
                          }
                          strokeWidth={
                            chosen ? 3 : user.outcome === "waiting" ? 2 : 1
                          }
                        />
                      </G>
                    );
                  })}
                  {hidden > 0 && (
                    <SvgText
                      x={center.x + 34}
                      y={center.y + layout.crowdOffset + 4}
                      fontSize={12}
                      fontFamily={font.medium}
                      fill={theme.muted}
                    >
                      {`+${hidden}`}
                    </SvgText>
                  )}
                </G>
              );
            })}
          </Svg>
        </ScrollView>
      )}
    </View>
  );
});

interface Position {
  x: number;
  y: number;
}

function createLayout(
  places: MapPlace[],
  servers: MapServer[],
  available: number,
  height?: number
) {
  const cloudServers = servers.filter((server) => server.cloud);
  const cloudSwitches = new Set(cloudServers.map((server) => server.switch));
  const cityPlaces = places.filter((place) => !cloudSwitches.has(place.id));

  const xs = cityPlaces.map((place) => place.at[0]);
  const ys = cityPlaces.map((place) => place.at[1]);
  const [left, right] = [Math.min(...xs, 0), Math.max(...xs, 0)];
  const [top, bottom] = [Math.min(...ys, 0), Math.max(...ys, 0)];
  const columns = Math.max(1, right - left);
  const rows = Math.max(1, bottom - top);

  const width = Math.max(available, columns * MIN_COLUMN + MARGIN * 2);
  const column = (width - MARGIN * 2) / columns;
  const cityTop = (height ? 26 : MARGIN) + (cloudServers.length ? 52 : 0);
  const row = height
    ? Math.min(118, Math.max(MIN_ROW, (height - cityTop - BELOW) / rows))
    : Math.min(100, Math.max(72, 420 / rows));

  const of = ([x, y]: Point): Position => ({
    x: right === left ? width / 2 : MARGIN + (x - left) * column,
    y: cityTop + (y - top) * row,
  });

  const serverPositions = new Map<number, Position>();
  cloudServers.forEach((server, index) => {
    serverPositions.set(server.id, {
      x: width / 2 + (index - (cloudServers.length - 1) / 2) * SERVER * 2.8,
      y: 20,
    });
  });
  const cohabiting = new Map<string, MapServer[]>();
  for (const server of servers) {
    if (server.cloud) continue;
    const key = String(server.at);
    cohabiting.set(key, [...(cohabiting.get(key) ?? []), server]);
  }
  for (const group of cohabiting.values()) {
    const center = of(group[0].at);
    group.forEach((server, index) => {
      serverPositions.set(server.id, {
        x: center.x + (index - (group.length - 1) / 2) * (SERVER + 4),
        y: center.y - 4,
      });
    });
  }

  const positionOfSwitch = new Map(
    cityPlaces.map((place) => [place.id, of(place.at)])
  );
  for (const server of cloudServers) {
    if (server.switch !== null) {
      positionOfSwitch.set(server.switch, serverPositions.get(server.id)!);
    }
  }

  return {
    width,
    height: cityTop + (bottom - top) * row + BELOW,
    cityPlaces,
    /** Users stand below the place, so they don't cover its server */
    crowdOffset: 30,
    of,
    ofServer: (id: number) => serverPositions.get(id),
    ofSwitch: (id: number) => positionOfSwitch.get(id),
    isCloudSwitch: (ids: number[]) => ids.some((id) => cloudSwitches.has(id)),
  };
}

/** A curve between two servers, with a tip at the end. */
function arrow(from: Position, to: Position): string {
  const distance = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const [ux, uy] = [(to.x - from.x) / distance, (to.y - from.y) / distance];
  const gap = SERVER / 2 + 6;
  const start = { x: from.x + ux * gap, y: from.y + uy * gap };
  const end = { x: to.x - ux * gap, y: to.y - uy * gap };
  const bend = Math.min(36, distance / 5);
  const control = {
    x: (start.x + end.x) / 2 - uy * bend,
    y: (start.y + end.y) / 2 + ux * bend,
  };
  const angle = Math.atan2(end.y - control.y, end.x - control.x);
  const tip = (turn: number) =>
    `${end.x - 9 * Math.cos(angle + turn)} ${end.y - 9 * Math.sin(angle + turn)}`;
  return (
    `M${start.x} ${start.y}Q${control.x} ${control.y} ${end.x} ${end.y}` +
    `M${tip(0.5)}L${end.x} ${end.y}L${tip(-0.5)}`
  );
}
