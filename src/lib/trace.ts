import type { RunSummary } from "./api";
import type { Point } from "./scenario/types";

export type ServiceStatus = "unplaced" | "hosted" | "placing" | "moving";

/** [status, current server, destination server] */
export type ServiceState = [ServiceStatus, number | null, number | null];
/** [application, delay or null while waiting, late, network path] */
export type RequestState = [number, number | null, boolean, number[]];
/** [cpu, memory, disk, power] in use */
export type ServerState = [number, number, number, number];

export interface TraceEvent {
  type: "placing" | "placed" | "moving" | "moved";
  service: number;
  from: number | null;
  to: number | null;
}

export interface Frame {
  step: number;
  servers: ServerState[];
  services: ServiceState[];
  users: { at: Point; requests: RequestState[] }[];
  events: TraceEvent[];
  decisions: string[];
  omittedDecisions: number;
  stats: {
    answered: number;
    waiting: number;
    late: number;
    averageDelay: number | null;
    placed: number;
    moving: number;
    edgeCpuUse: number;
    power: number;
  };
}

export interface ServerInfo {
  id: number;
  name: string;
  at: Point;
  cpu: number;
  memory: number;
  disk: number;
  cloud: boolean;
  switch: number | null;
}

export interface ServiceInfo {
  id: number;
  name: string;
  cpu: number;
  memory: number;
  app: number | null;
  users: number[];
}

export interface UserInfo {
  id: number;
  slas: Record<string, number>;
  apps: number[];
}

export interface Trace {
  version: number;
  run: { algorithm: string; seed: number; maxSteps: number };
  entities: {
    servers: ServerInfo[];
    services: ServiceInfo[];
    users: UserInfo[];
    switches: { id: number; at: Point }[];
    links: { id: number; between: [number, number]; delay: number }[];
  };
  frames: Frame[];
  summary: RunSummary;
}

export type Outcome = "onTime" | "late" | "waiting" | "idle";

export type Selection = { kind: "server" | "service" | "user"; id: number };

/** The worst thing happening among some requests. */
export function outcomeOf(requests: RequestState[]): Outcome {
  if (!requests.length) return "idle";
  if (requests.some(([, , late]) => late)) return "late";
  if (requests.some(([, delay]) => delay === null)) return "waiting";
  return "onTime";
}

export interface Segment {
  from: number;
  /** Not included */
  to: number;
  outcome: Outcome;
  server: number | null;
  moving: boolean;
}

export interface Ribbon {
  service: ServiceInfo;
  segments: Segment[];
  /** Steps in which its users were late or waiting */
  troubledSteps: number;
}

/** Where each service ran over time and how its users were served. */
export function buildRibbons(trace: Trace): Ribbon[] {
  const requestsByApp = trace.frames.map((frame) => {
    const byApp = new Map<number, RequestState[]>();
    for (const user of frame.users) {
      for (const request of user.requests) {
        const list = byApp.get(request[0]);
        if (list) list.push(request);
        else byApp.set(request[0], [request]);
      }
    }
    return byApp;
  });

  return trace.entities.services.map((service, position) => {
    const segments: Segment[] = [];
    let troubledSteps = 0;
    trace.frames.forEach((frame, index) => {
      const [status, server] = frame.services[position];
      const outcome = outcomeOf(
        (service.app !== null && requestsByApp[index].get(service.app)) || []
      );
      if (outcome === "late" || outcome === "waiting") troubledSteps++;
      const moving = status === "moving";
      const last = segments.at(-1);
      if (
        last &&
        last.outcome === outcome &&
        last.server === server &&
        last.moving === moving
      ) {
        last.to = index + 1;
      } else {
        segments.push({ from: index, to: index + 1, outcome, server, moving });
      }
    });
    return { service, segments, troubledSteps };
  });
}

/** Steps worth stopping at: something was placed or moved, or lateness changed. */
export function findNotableSteps(trace: Trace): number[] {
  return trace.frames.flatMap((frame, index) =>
    frame.events.length ||
    (index > 0 && frame.stats.late !== trace.frames[index - 1].stats.late)
      ? [index]
      : []
  );
}

export interface Related {
  servers: Set<number>;
  services: Set<number>;
  users: Set<number>;
  paths: number[][];
}

/** Everything connected to the selection in a step. */
export function findRelated(
  trace: Trace,
  frame: Frame,
  selection: Selection
): Related {
  const { services, users } = trace.entities;
  const chosen = services.filter((service, position) => {
    if (selection.kind === "service") return service.id === selection.id;
    if (selection.kind === "user") return service.users.includes(selection.id);
    const [, server, target] = frame.services[position];
    return server === selection.id || target === selection.id;
  });
  const related: Related = {
    servers: new Set(selection.kind === "server" ? [selection.id] : []),
    services: new Set(chosen.map((service) => service.id)),
    users: new Set(chosen.flatMap((service) => service.users)),
    paths: [],
  };
  if (selection.kind === "user") related.users = new Set([selection.id]);

  services.forEach((service, position) => {
    if (selection.kind === "server" || !related.services.has(service.id))
      return;
    const [, server, target] = frame.services[position];
    if (server !== null) related.servers.add(server);
    if (target !== null) related.servers.add(target);
  });
  const apps = new Set(chosen.map((service) => service.app));
  users.forEach((user, position) => {
    if (!related.users.has(user.id)) return;
    for (const [app, , , path] of frame.users[position].requests) {
      if (apps.has(app)) related.paths.push(path);
    }
  });
  return related;
}

export const EVENT_TEXT: Record<
  TraceEvent["type"],
  (event: TraceEvent) => string
> = {
  placing: (e) => `Service ${e.service} is being prepared on server ${e.to}`,
  placed: (e) => `Service ${e.service} started on server ${e.to}`,
  moving: (e) =>
    `Service ${e.service} is moving from server ${e.from} to ${e.to}`,
  moved: (e) => `Service ${e.service} moved from server ${e.from} to ${e.to}`,
};
