import { DEFAULT_SETTINGS, buildScenario } from "../src/lib/scenario/build";
import { isCloud, isWalking } from "../src/lib/scenario/edit";
import { createRandom } from "../src/lib/scenario/random";
import {
  PARTS,
  canShuffle,
  settingsOf,
  shufflePart,
} from "../src/lib/scenario/shuffle";
import { type Scenario, itemsOf } from "../src/lib/scenario/types";
import { findProblems } from "../src/lib/scenario/validate";

const city = buildScenario(DEFAULT_SETTINGS);
const draw = (part: (typeof PARTS)[number], scenario = city) =>
  shufflePart(scenario, part, DEFAULT_SETTINGS, createRandom(99));
const places = (scenario: Scenario, type: string) =>
  itemsOf(scenario, type).map(({ attributes }) => attributes.coordinates);
const walks = (scenario: Scenario) =>
  itemsOf(scenario, "User").map(({ attributes }) =>
    JSON.stringify(attributes.coordinates_trace)
  );

it.each(PARTS)("draws the %s and the city still works", (part) => {
  const before = JSON.stringify(city);
  const drawn = draw(part);
  expect(JSON.stringify(drawn)).not.toBe(before);
  expect(JSON.stringify(city)).toBe(before);
  expect(findProblems(drawn).filter(({ level }) => level === "error")).toEqual(
    []
  );
});

it("leaves the rest as it is", () => {
  const servers = draw("servers");
  expect(places(servers, "User")).toEqual(places(city, "User"));
  // Each in its own place, and the cloud where it was
  const near = itemsOf(servers, "EdgeServer").filter((s) => !isCloud(s));
  const spots = near.map(({ attributes }) => String(attributes.coordinates));
  expect(new Set(spots).size).toBe(near.length);
  expect(itemsOf(servers, "EdgeServer").filter(isCloud)).toEqual(
    itemsOf(city, "EdgeServer").filter(isCloud)
  );

  const users = draw("users");
  expect(places(users, "EdgeServer")).toEqual(places(city, "EdgeServer"));
  const walking = (s: Scenario) => itemsOf(s, "User").map(isWalking);
  expect(walking(users)).toEqual(walking(city));

  expect(places(draw("walks"), "User")).toEqual(places(city, "User"));
  expect(walks(draw("walks"))).not.toEqual(walks(city));
  expect(walks(draw("needs"))).toEqual(walks(city));
});

it("knows both sides of where a server is", () => {
  const drawn = draw("servers");
  for (const server of itemsOf(drawn, "EdgeServer")) {
    const { id } = server.attributes;
    for (const [type, field] of [
      ["BaseStation", "base_station"],
      ["NetworkSwitch", "network_switch"],
    ]) {
      const holders = itemsOf(drawn, type).filter((item) =>
        item.relationships.edge_servers.some((s: { id: number }) => s.id === id)
      );
      expect(holders.map((h) => h.attributes.id)).toEqual([
        server.relationships[field].id,
      ]);
    }
  }
});

it("finds the answers that a city would have", () => {
  const settings = { ...DEFAULT_SETTINGS, columns: 5, rows: 3, walking: 0 };
  const same = settingsOf(buildScenario(settings));
  expect(same).toMatchObject({
    columns: 5,
    rows: 3,
    servers: 6,
    users: 20,
    walking: 0,
    cloud: true,
  });
  expect(canShuffle(buildScenario(settings), "walks")).toBe(false);
  expect(settingsOf({}).users).toBe(1);
});
