import { parentOf } from "@/lib/way-back";

jest.mock("expo-router", () => ({}));

test("every page that isn't a section has a way back", () => {
  for (const [path, parent] of [
    ["/runs/new", "/"],
    ["/runs/1f", "/"],
    ["/compare", "/"],
    ["/scenarios/new", "/scenarios"],
    ["/algorithms/1f", "/algorithms"],
    ["/about", "/account"],
  ]) {
    expect(parentOf(path)).toBe(parent);
  }
  for (const path of ["/", "/scenarios", "/algorithms", "/guide", "/account"]) {
    expect(parentOf(path)).toBeNull();
  }
});
