import { compareLines, countChanges } from "../src/lib/algorithms/compare";

const marks = (before: string, after: string) =>
  compareLines(before, after).map(
    ({ kind, text }) => ({ same: " ", added: "+", removed: "-" })[kind] + text
  );

test("says which lines only one of them has", () => {
  expect(marks("a\nb\nc\nd", "a\nx\nc\nd\ne")).toEqual([
    " a",
    "-b",
    "+x",
    " c",
    " d",
    "+e",
  ]);
  expect(countChanges("a\nb\nc\nd", "a\nx\nc\nd\ne")).toEqual({
    added: 2,
    removed: 1,
  });
});

test("the same line many times is not confused", () => {
  expect(marks("a\na\na", "a\na")).toEqual([" a", " a", "-a"]);
  expect(marks("a\na", "a\na")).toEqual([" a", " a"]);
});

test("any difference leads from one to the other", () => {
  let seed = 7;
  const random = (most: number) => (seed = (seed * 16807) % 2147483647) % most;
  for (let round = 0; round < 200; round++) {
    const text = () =>
      Array.from({ length: random(12) + 1 }, () => "abc"[random(3)]).join("\n");
    const [before, after] = [text(), text()];
    const lines = compareLines(before, after);
    const without = (kind: string) =>
      lines
        .filter((line) => line.kind !== kind)
        .map(({ text: line }) => line)
        .join("\n");
    expect([without("added"), without("removed")]).toEqual([before, after]);
  }
});

test("very big changes don't take forever", () => {
  const many = (letter: string) =>
    Array.from({ length: 5000 }, (_, i) => letter + i).join("\n");
  const start = Date.now();
  expect(countChanges(many("a"), many("b"))).toEqual({
    added: 5000,
    removed: 5000,
  });
  expect(Date.now() - start).toBeLessThan(1000);
});
