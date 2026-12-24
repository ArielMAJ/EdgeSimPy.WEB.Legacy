/** A tiny city that never ends, only to be looked at. The real simulator isn't here. */
export interface Spot {
  x: number;
  y: number;
}

interface Walker {
  home: Spot;
  reach: Spot;
  pace: Spot;
  phase: number;
}

export interface Person extends Spot {
  server: number;
  /** Too far from the server that has their service */
  late: boolean;
  lateSince: number;
  /** While their service goes to another server */
  move: { from: number; start: number } | null;
}

export interface City {
  cells: string[];
  servers: Spot[];
  walkers: Walker[];
}

const CELL = 44;
const LATE_FOR = 1.1;
export const MOVE_TAKES = 0.9;
/** How much closer another server has to be */
const WORTH_IT = 1.35;

/** Always the same numbers, so the city doesn't change each time the page opens. */
const spread = (index: number, by: number) => (index * by + 0.37) % 1;

const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

const nearest = (servers: Spot[], at: Spot) =>
  servers.reduce(
    (best, server, index) =>
      distance(server, at) < distance(servers[best], at) ? index : best,
    0
  );

const hexagon = ({ x, y }: Spot) =>
  `M${[0, 1, 2, 3, 4, 5]
    .map((corner) => {
      const angle = (Math.PI / 3) * corner + Math.PI / 6;
      const at = (value: number) => value.toFixed(1);
      return `${at(x + CELL * Math.cos(angle))} ${at(y + CELL * Math.sin(angle))}`;
    })
    .join("L")}Z`;

export function buildCity(width: number, height: number): City {
  const across = CELL * Math.sqrt(3);
  const down = CELL * 1.5;
  const centers: Spot[] = [];
  for (let row = 0; row * down < height + CELL; row++) {
    for (let column = 0; column * across < width + across; column++) {
      centers.push({
        x: column * across + (row % 2 ? across / 2 : 0),
        y: row * down,
      });
    }
  }
  const small = width < 600 || height < 400;
  const wanted = small
    ? [
        [0.14, 0.35],
        [0.52, 0.2],
        [0.86, 0.42],
      ]
    : [
        [0.2, 0.2],
        [0.55, 0.12],
        [0.84, 0.3],
        [0.34, 0.42],
        [0.68, 0.5],
      ];
  const servers = wanted.map(
    ([x, y]) => centers[nearest(centers, { x: x * width, y: y * height })]
  );
  const people = small ? 9 : 20;
  // The text is below, so people stay above it
  const bottom = small ? 0.6 : 0.62;
  const reach = { x: width * 0.17, y: height * 0.09 };
  /** So that nobody walks out of the city */
  const inside = (share: number, room: number, from: number, to: number) =>
    from + room + share * (to - from - 2 * room);
  return {
    cells: centers.map(hexagon),
    servers,
    walkers: Array.from({ length: people }, (_, index) => ({
      home: {
        x: inside(spread(index, 0.618), reach.x, 14, width - 14),
        y: inside(spread(index, 0.414), reach.y, 14, bottom * height),
      },
      reach,
      pace: {
        x: 0.16 + 0.12 * spread(index, 0.732),
        y: 0.13 + 0.14 * spread(index, 0.236),
      },
      phase: index * 1.7,
    })),
  };
}

/** Where everyone is after some seconds, and who serves them. */
export function walk(
  { servers, walkers }: City,
  time: number,
  before: Person[] | null
): Person[] {
  return walkers.map(({ home, reach, pace, phase }, index) => {
    const at = {
      x: home.x + reach.x * Math.sin(time * pace.x + phase),
      y: home.y + reach.y * Math.sin(time * pace.y + phase * 2),
    };
    const closest = nearest(servers, at);
    const last = before?.[index];
    if (!last) {
      return { ...at, server: closest, late: false, lateSince: 0, move: null };
    }
    if (last.move) {
      const arrived = time - last.move.start >= MOVE_TAKES;
      return {
        ...last,
        ...at,
        late: !arrived,
        move: arrived ? null : last.move,
      };
    }
    const late =
      distance(servers[last.server], at) >
      WORTH_IT * distance(servers[closest], at);
    if (!late) return { ...last, ...at, late };
    const lateSince = last.late ? last.lateSince : time;
    return time - lateSince < LATE_FOR
      ? { ...last, ...at, late, lateSince }
      : {
          ...at,
          late,
          lateSince,
          server: closest,
          move: { from: last.server, start: time },
        };
  });
}
