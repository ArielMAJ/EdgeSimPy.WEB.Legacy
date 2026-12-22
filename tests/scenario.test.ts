import { DEFAULT_SETTINGS, buildScenario } from "../src/lib/scenario/build";
import {
  addServer,
  addUser,
  isWalking,
  moveUser,
  placesForUsers,
  removeItem,
} from "../src/lib/scenario/edit";
import { parseScenario } from "../src/lib/scenario/json";
import { Item, itemsOf } from "../src/lib/scenario/types";
import { findProblems } from "../src/lib/scenario/validate";

const scenario = buildScenario(DEFAULT_SETTINGS);
const errors = (s = scenario) =>
  findProblems(s).filter((problem) => problem.level === "error");

describe("Guided scenarios", () => {
  it.each([
    DEFAULT_SETTINGS,
    { ...DEFAULT_SETTINGS, columns: 2, rows: 1, servers: 1, users: 1 },
    { ...DEFAULT_SETTINGS, columns: 8, rows: 8, servers: 40, users: 200 },
    { ...DEFAULT_SETTINGS, cloud: false, tolerance: "strict" as const },
  ])("have no errors (%#)", (settings) => {
    expect(errors(buildScenario(settings))).toEqual([]);
  });

  it("repeat with the same seed and change with another", () => {
    expect(buildScenario(DEFAULT_SETTINGS)).toEqual(scenario);
    expect(buildScenario({ ...DEFAULT_SETTINGS, seed: 2 })).not.toEqual(
      scenario
    );
  });

  it("have the chosen share of walking users, never in the cloud", () => {
    const users = itemsOf(scenario, "User");
    expect(users.filter(isWalking)).toHaveLength(10);
    const places = placesForUsers(scenario).map(String);
    const visited = users.flatMap((u: Item) => u.attributes.coordinates_trace);
    expect(visited.every((point) => places.includes(String(point)))).toBe(true);
  });
});

describe("Editing", () => {
  const place = placesForUsers(scenario)[3];

  it("adds and moves items without breaking anything", () => {
    let changed = addServer(scenario, place, "E5645");
    changed = addUser(changed, { at: place, cpu: 2, memory: 1024, sla: 40 });
    changed = moveUser(changed, 1, place);
    expect(errors(changed)).toEqual([]);
    expect(itemsOf(changed, "User")).toHaveLength(21);
    expect(itemsOf(scenario, "User")).toHaveLength(20);
  });

  it.each(["User", "Service", "Application"])(
    "removing a %s also removes what depended on it",
    (type) => {
      const changed = removeItem(scenario, type, 1);
      expect(errors(changed)).toEqual([]);
      for (const other of ["User", "Service", "Application"]) {
        expect(itemsOf(changed, other)).toHaveLength(19);
      }
      expect(
        itemsOf(changed, "CircularDurationAndIntervalAccessPattern")
      ).toHaveLength(19);
    }
  );

  it("warns when the server with the registry is removed", () => {
    const messages = errors(removeItem(scenario, "EdgeServer", 1)).map(
      (problem) => problem.message
    );
    expect(messages).toContain("Add at least one container registry.");
  });
});

describe("Files", () => {
  it("accepts Python's Infinity without touching names", () => {
    const parsed = parseScenario(
      '{"User":[{"attributes":{"id":1,"a":Infinity,"b":[-Infinity],"name":"To Infinity"}}]}'
    );
    expect(parsed.User[0].attributes).toEqual({
      id: 1,
      a: "Infinity",
      b: ["-Infinity"],
      name: "To Infinity",
    });
  });

  it.each(["[]", "{", '{"User":{}}', '{"User":[{}]}'])("refuses %s", (text) => {
    expect(() => parseScenario(text)).toThrow();
  });
});
