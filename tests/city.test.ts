import { type Person, buildCity, walk } from "../src/components/auth/city";

describe.each([
  ["computer", 800, 900],
  ["phone", 390, 290],
])("the city of the login page on a %s", (_, width, height) => {
  const city = buildCity(width, height);

  it("moves services to closer servers, and nobody leaves", () => {
    let people: Person[] | null = null;
    let moves = 0;
    for (let time = 0; time < 300; time += 0.05) {
      const before: Person[] | null = people;
      people = walk(city, time, people);
      people.forEach(({ x, y, move, server }, index) => {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(width);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(height);
        expect(city.servers[server]).toBeDefined();
        if (move && !before?.[index].move) moves += 1;
      });
    }
    expect(moves).toBeGreaterThan(10);
  });
});
