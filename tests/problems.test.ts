import { buildScenario, DEFAULT_SETTINGS } from "../src/lib/scenario/build";
import type { Scenario } from "../src/lib/scenario/types";
import { findProblems } from "../src/lib/scenario/validate";

/** What is said of a city after something in it was broken */
const after = (change: (city: Scenario) => void) => {
  const city = buildScenario({ ...DEFAULT_SETTINGS, users: 3 });
  change(city);
  return findProblems(city).map(({ level, message }) => `${level}: ${message}`);
};

it("finds nothing wrong in a city that was just drawn", () => {
  expect(after(() => {})).toEqual([]);
});

it("asks for what every city needs", () => {
  expect(findProblems({}).map(({ message }) => message)).toEqual(
    expect.arrayContaining([
      "Add at least one server.",
      "Add at least one user.",
      "Add at least one service.",
      "Add at least one base station.",
      "Add at least one container registry.",
    ])
  );
});

it.each<[string, (city: Scenario) => void]>([
  [
    'error: The type "Car" is not supported by EdgeSimPy.',
    (c) => (c.Car = c.User),
  ],
  [
    "error: User 1 appears more than once.",
    (c) => (c.User[1].attributes.id = 1),
  ],
  [
    "error: Base station 1 has no network switch.",
    (c) => (c.BaseStation[0].relationships.network_switch = null),
  ],
  [
    "error: Server 1 has no base station.",
    (c) => (c.EdgeServer[0].relationships.base_station = null),
  ],
  [
    "error: User 1 moves to 50,50, which has no base station.",
    (c) => c.User[0].attributes.coordinates_trace.push([50, 50]),
  ],
  [
    "error: User 1 requires a delay limit and an access pattern for application 1.",
    (c) => (c.User[0].attributes.delay_slas = {}),
  ],
  [
    "error: User 1 does not use any application.",
    (c) => (c.User[0].relationships.applications = []),
  ],
  [
    "error: Application 1 has no users.",
    (c) => (c.Application[0].relationships.users = []),
  ],
  [
    "error: Application 1 has no services.",
    (c) => (c.Application[0].relationships.services = []),
  ],
  [
    "error: Service 1 uses an image that does not exist.",
    (c) => (c.Service[0].attributes.image_digest = "?"),
  ],
  [
    "warning: Service 1 does not fit on any server.",
    (c) => (c.Service[0].attributes.cpu_demand = 1e9),
  ],
  [
    "warning: 1 service starts as available without a server.",
    (c) => (c.Service[0].attributes._available = true),
  ],
  [
    "error: Network switch 2 is not connected to the others.",
    (c) =>
      (c.NetworkLink = c.NetworkLink.filter(
        ({ relationships }) =>
          !relationships.nodes.some(({ id }: { id: number }) => id === 1)
      )),
  ],
])("says: %s", (message, change) => {
  expect(
    after(change).filter((it) => it.startsWith(message)).length
  ).toBeGreaterThan(0);
});

it("counts what the servers can take, without a cloud to help them", () => {
  const messages = after((city) => {
    city.EdgeServer = city.EdgeServer.filter(
      ({ attributes }) => attributes.model_name !== "CLOUD"
    ).slice(0, 1);
    city.EdgeServer[0].attributes.cpu = 1;
  });
  expect(messages.join()).toMatch(
    /warning: The services require \d+ CPUs and the servers have 1\./
  );
});
