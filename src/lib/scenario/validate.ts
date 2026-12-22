import { isCloud } from "./edit";
import {
  ACCESS_PATTERN,
  Item,
  Point,
  RANDOM_ACCESS_PATTERN,
  Reference,
  Scenario,
  findItem,
  isReference,
  itemsOf,
} from "./types";

export interface Problem {
  /** Errors stop a simulation. Warnings make its results misleading. */
  level: "error" | "warning";
  message: string;
  item?: Reference;
}

const KNOWN_TYPES = new Set([
  "NetworkSwitch",
  "NetworkLink",
  "BaseStation",
  "User",
  "ContainerLayer",
  "ContainerImage",
  "Service",
  "ContainerRegistry",
  "Application",
  "EdgeServer",
  "NetworkFlow",
  ACCESS_PATTERN,
  RANDOM_ACCESS_PATTERN,
]);

export function findProblems(scenario: Scenario): Problem[] {
  const problems: Problem[] = [];
  const report =
    (level: Problem["level"]) =>
    (message: string, type?: string, item?: Item) =>
      problems.push({
        level,
        message,
        item:
          type && item ? { class: type, id: item.attributes.id } : undefined,
      });
  const error = report("error");
  const warn = report("warning");

  for (const [type, names] of [
    ["EdgeServer", "server"],
    ["User", "user"],
    ["Service", "service"],
    ["BaseStation", "base station"],
    ["ContainerRegistry", "container registry"],
  ] as const) {
    if (!itemsOf(scenario, type).length) error(`Add at least one ${names}.`);
  }

  for (const [type, items] of Object.entries(scenario)) {
    if (!KNOWN_TYPES.has(type)) {
      error(`EdgeSimPy doesn't know the type "${type}".`);
      continue;
    }
    const seen = new Set<number>();
    for (const item of items) {
      const { id } = item.attributes;
      if (seen.has(id))
        error(`${type} ${id} appears more than once.`, type, item);
      seen.add(id);
      for (const missing of missingReferences(scenario, item)) {
        error(
          `${type} ${id} mentions ${missing.class} ${missing.id}, which doesn't exist.`,
          type,
          item
        );
      }
    }
  }

  const stations = new Set(
    itemsOf(scenario, "BaseStation").map((s) =>
      String(s.attributes.coordinates)
    )
  );
  for (const station of itemsOf(scenario, "BaseStation")) {
    if (!station.relationships.network_switch) {
      error(
        `Base station ${station.attributes.id} has no network switch.`,
        "BaseStation",
        station
      );
    }
  }
  for (const server of itemsOf(scenario, "EdgeServer")) {
    if (!server.relationships.base_station) {
      error(
        `Server ${server.attributes.id} has no base station.`,
        "EdgeServer",
        server
      );
    }
  }

  for (const user of itemsOf(scenario, "User")) {
    const { id, coordinates, coordinates_trace: trace = [] } = user.attributes;
    const lost = [coordinates, ...trace].find(
      (point: Point) => !stations.has(String(point))
    );
    if (lost) {
      error(
        `User ${id} goes to ${lost}, where there is no base station.`,
        "User",
        user
      );
    }
    for (const app of user.relationships.applications ?? []) {
      const incomplete =
        user.attributes.delay_slas?.[app.id] == null ||
        !user.relationships.access_patterns?.[app.id] ||
        !user.attributes.making_requests?.[app.id];
      if (incomplete) {
        error(
          `User ${id} needs a delay limit and an access pattern for application ${app.id}.`,
          "User",
          user
        );
      }
    }
    if (!user.relationships.applications?.length) {
      error(`User ${id} doesn't use any application.`, "User", user);
    }
  }

  for (const app of itemsOf(scenario, "Application")) {
    const { id } = app.attributes;
    if (!app.relationships.users?.length) {
      error(`Application ${id} has no users.`, "Application", app);
    }
    if (!app.relationships.services?.length) {
      error(`Application ${id} has no services.`, "Application", app);
    }
  }

  checkServices(scenario, error, warn);
  checkNetwork(scenario, error);
  return problems;
}

type Report = (message: string, type?: string, item?: Item) => void;

function checkServices(scenario: Scenario, error: Report, warn: Report) {
  const images = new Set(
    itemsOf(scenario, "ContainerImage").map((image) => image.attributes.digest)
  );
  const servers = itemsOf(scenario, "EdgeServer");
  const pretending: number[] = [];
  let demand = 0;

  for (const service of itemsOf(scenario, "Service")) {
    const { id, cpu_demand: cpu, memory_demand: memory } = service.attributes;
    demand += cpu;
    if (!images.has(service.attributes.image_digest)) {
      error(
        `Service ${id} uses an image that doesn't exist.`,
        "Service",
        service
      );
    }
    if (
      servers.length &&
      !servers.some(
        (server) =>
          server.attributes.cpu >= cpu && server.attributes.memory >= memory
      )
    ) {
      warn(`Service ${id} doesn't fit in any server.`, "Service", service);
    }
    if (service.attributes._available && !service.relationships.server) {
      pretending.push(id);
    }
  }

  if (pretending.length) {
    warn(
      `${pretending.length} services start as available without a server. EdgeSimPy gives their users a delay anyway, so this app counts them as waiting.`
    );
  }
  const capacity = servers
    .filter((server) => !isCloud(server))
    .reduce((total, server) => total + server.attributes.cpu, 0);
  if (servers.length && demand > capacity && !servers.some(isCloud)) {
    warn(
      `The services need ${demand} CPUs and the servers have ${capacity}, so some will never run.`
    );
  }
}

function checkNetwork(scenario: Scenario, error: Report) {
  const switches = itemsOf(scenario, "NetworkSwitch");
  if (!switches.length) return;
  const connections = new Map<number, number[]>();
  for (const networkLink of itemsOf(scenario, "NetworkLink")) {
    const [a, b] = networkLink.relationships.nodes ?? [];
    if (!a || !b) continue;
    connections.set(a.id, [...(connections.get(a.id) ?? []), b.id]);
    connections.set(b.id, [...(connections.get(b.id) ?? []), a.id]);
  }
  const reached = new Set([switches[0].attributes.id]);
  const pending = [...reached];
  while (pending.length) {
    for (const next of connections.get(pending.pop()!) ?? []) {
      if (!reached.has(next)) {
        reached.add(next);
        pending.push(next);
      }
    }
  }
  const alone = switches.find((item) => !reached.has(item.attributes.id));
  if (alone) {
    error(
      `Network switch ${alone.attributes.id} can't be reached from the others.`,
      "NetworkSwitch",
      alone
    );
  }
}

function missingReferences(scenario: Scenario, item: Item): Reference[] {
  return Object.values(item.relationships)
    .flatMap((value) =>
      isReference(value)
        ? [value]
        : value && typeof value === "object"
          ? Object.values(value).filter(isReference)
          : []
    )
    .filter(
      (reference) =>
        reference.class !== "Topology" &&
        !findItem(scenario, reference.class, reference.id)
    );
}
