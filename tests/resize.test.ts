import { DEFAULT_SETTINGS, buildScenario } from "../src/lib/scenario/build";
import { isWalking, placesForUsers } from "../src/lib/scenario/edit";
import { resizeCity, sizeOf } from "../src/lib/scenario/resize";
import { Scenario, itemsOf } from "../src/lib/scenario/types";
import { findProblems } from "../src/lib/scenario/validate";

const city = buildScenario(DEFAULT_SETTINGS);
const errors = (scenario: Scenario) =>
  findProblems(scenario).filter((problem) => problem.level === "error");
const amount = (scenario: Scenario, type: string) =>
  itemsOf(scenario, type).length;

describe("Changing the size of a city", () => {
  it("knows its size, with and without a cloud", () => {
    expect(sizeOf(city)).toEqual({ columns: 4, rows: 4 });
    const far = { ...DEFAULT_SETTINGS, cloud: false, columns: 7, rows: 1 };
    expect(sizeOf(buildScenario(far))).toEqual({ columns: 7, rows: 1 });
  });

  it("doesn't guess the size of a city that isn't a grid", () => {
    const other = structuredClone(city);
    other.BaseStation[2].attributes.coordinates = [3.5, 0];
    expect(sizeOf(other)).toBeNull();
    expect(resizeCity(other, { columns: 5, rows: 5 })).toBe(other);
  });

  it("grows without touching what was there", () => {
    const bigger = resizeCity(city, { columns: 6, rows: 5 });
    expect(sizeOf(bigger)).toEqual({ columns: 6, rows: 5 });
    expect(placesForUsers(bigger)).toHaveLength(30);
    expect(errors(bigger)).toEqual([]);
    expect(bigger.User).toEqual(city.User);
    expect(bigger.EdgeServer).toEqual(city.EdgeServer);
    // The same streets as a city that began with this size
    const built = buildScenario({ ...DEFAULT_SETTINGS, columns: 6, rows: 5 });
    expect(amount(bigger, "NetworkLink")).toBe(amount(built, "NetworkLink"));
  });

  it.each([
    { columns: 2, rows: 3 },
    { columns: 1, rows: 1 },
    { columns: 6, rows: 1 },
  ])("shrinks to %p and loses nobody", (size) => {
    const smaller = resizeCity(city, size);
    expect(sizeOf(smaller)).toEqual(size);
    expect(errors(smaller)).toEqual([]);
    for (const type of ["User", "EdgeServer", "Service", "ContainerRegistry"]) {
      expect(amount(smaller, type)).toBe(amount(city, type));
    }
    const built = buildScenario({ ...DEFAULT_SETTINGS, ...size });
    expect(amount(smaller, "NetworkLink")).toBe(amount(built, "NetworkLink"));
    // The original stays as it was, for undo
    expect(sizeOf(city)).toEqual({ columns: 4, rows: 4 });
  });

  it("people who walked go on walking, inside of it", () => {
    const smaller = resizeCity(city, { columns: 3, rows: 2 });
    expect(smaller.User.filter(isWalking)).toHaveLength(
      city.User.filter(isWalking).length
    );
  });
});
