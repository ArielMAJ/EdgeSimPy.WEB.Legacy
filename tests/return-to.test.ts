import { returnStorage } from "../src/lib/return-storage";
import { returnTo } from "../src/lib/return-to";

it("goes back only who was there", () => {
  returnTo.save("/scenarios/1?tab=map", "7");
  expect(returnTo.read("7")).toBe("/scenarios/1?tab=map");
  expect(returnTo.read("8")).toBe("/");
  returnTo.save("/runs/1", null);
  expect(returnTo.read("8")).toBe("/runs/1");
  returnTo.clear();
  expect(returnTo.read("8")).toBe("/");
});

it("keeps the page when the first one opens on the way to the login", () => {
  returnTo.save("/scenarios", "7");
  returnTo.save("/", null);
  expect(returnTo.read("7")).toBe("/scenarios");
  // Who was in the first page goes back to it
  returnTo.save("/", "7");
  expect(returnTo.read("7")).toBe("/");
  returnTo.clear();
});

it("never leaves the app", () => {
  for (const path of ["//evil.example", "/\\evil", "https://evil.example", 5]) {
    returnStorage.save(JSON.stringify({ path, account: null }));
    expect(returnTo.read("7")).toBe("/");
  }
  returnStorage.save("{");
  expect(returnTo.read("7")).toBe("/");
});
