import { accountOf } from "../src/lib/account-of";

const token = (content: object) =>
  `x.${btoa(JSON.stringify(content)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}.y`;

it("tells the accounts of the same browser apart", () => {
  expect(accountOf(token({ uid: 7, sub: "ção?>@b.co".length }))).toBe("7");
  expect(accountOf(token({ uid: 8 }))).toBe("8");
});

it("has no account without a good token", () => {
  for (const bad of [null, undefined, "", "abc", "a.b.c", token({})]) {
    expect(accountOf(bad)).toBeNull();
  }
});
