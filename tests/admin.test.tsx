import type { Feature, Grant, Person } from "../src/lib/api";
import {
  WIDTHS,
  address,
  ana,
  answer,
  asked,
  field,
  isDisabled,
  names,
  openApp,
  page,
  press,
  refusal,
  settle,
  type,
  until,
  useApp,
} from "./helpers/app";

const defaults = {
  maxAccounts: 100,
  maxRunsPerDayOverall: 500,
  startingCredits: 10,
  maxScenarios: 20,
  maxAlgorithms: 15,
  maxSavedRuns: 50,
  maxRunsAtOnce: 2,
};
const own = {
  maxScenarios: null,
  maxAlgorithms: null,
  maxSavedRuns: null,
  maxRunsAtOnce: null,
};
const grant: Grant = {
  id: "g1",
  email: "bia@example.com",
  ...own,
  maxScenarios: 99,
};
const bia: Person = {
  id: "7",
  name: "Bia Lima",
  email: "bia@example.com",
  credits: 5,
  runsStarted: 3,
  savedRuns: 2,
  scenarios: 1,
  joinedAt: "2026-12-01T10:00:00Z",
};
const emails: Feature = {
  key: "emails",
  name: "Emails",
  description: "?",
  isOn: true,
  rollout: "everyone",
  percentage: 0,
  people: [],
  excludedPeople: [],
  changedBy: "Ada",
  changedAt: "2026-12-20T10:00:00Z",
};
const request = {
  id: "q1",
  algorithmId: "a1",
  algorithmName: "Closest",
  algorithmDescription: "Looks for the closest",
  ownerName: "Bia",
  ownerEmail: "bia@example.com",
  paper: null,
  askedAt: "2026-12-20T10:00:00Z",
};
const inUse = {
  limits: { ...defaults, maxScenarios: 30 },
  defaults,
  accounts: 8,
  runsToday: 12,
  changedAt: "2026-12-20T10:00:00Z",
};

const setNumber = async (name: string, value: string) => {
  await type(name, value);
  field(name).dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  await settle();
};

useApp();
beforeEach(() =>
  answer({
    currentUser: { ...ana, isAdmin: true },
    admin: { limits: inUse, grants: [grant] },
    people: [bia],
    features: [emails],
    featureChanges: [emails],
    creditHistoryOf: [
      {
        id: "c1",
        amount: -4,
        reason: "gift",
        createdAt: "2026-12-20T10:00:00Z",
      },
    ],
  })
);

it("is only for admins", async () => {
  answer({ currentUser: ana });
  await openApp("/admin");
  expect(page()).toContain("Only admins can see this page.");
  expect(names("[role=tab]")).not.toContain("Admin");
  expect(asked("admin")).toEqual([]);
});

describe("people", () => {
  it("are found by name, and more are shown when there are many", async () => {
    answer({
      people: ({ offset, search }: { offset: number; search: string }) =>
        search
          ? []
          : offset
            ? [{ ...bia, id: "99", name: "", email: null }]
            : Array.from({ length: 50 }, (_, id) => ({ ...bia, id: `p${id}` })),
    });
    await openApp("/admin");
    await press("Show more");
    expect(asked("people").at(-1)).toEqual({ search: "", offset: 50 });
    expect(page()).toContain("No name yet");
    expect(page()).toContain("Didn't log in recently");
    await press("Open No name yet");
    expect(page()).toContain(
      "You can change them after this person logs in again."
    );
    await press("Close");
    await type("Search", " zé ");
    await until(() =>
      expect(asked("people").at(-1)).toEqual({ search: "zé", offset: 0 })
    );
    await settle();
    expect(page()).toContain(
      "Nobody with this name or email has an account here."
    );
  });

  it("get credits, and give them back", async () => {
    answer({ giveCredits: 15 });
    await openApp("/admin");
    await press("Open Bia Lima");
    expect(page()).toContain("3 simulations started, 2 saved, 1 scenario.");
    expect(page()).toContain("Taken back by an admin");
    expect(isDisabled("Take 10 back")).toBe(true);
    await press("Give 10 credits");
    await setNumber("Amount", "3");
    await press("Take 3 back");
    expect(asked("giveCredits")).toEqual([
      { personId: "7", amount: 10 },
      { personId: "7", amount: -3 },
    ]);
    answer({ giveCredits: refusal("INTERNAL", "Not now.") });
    await press("Give 3 credits");
    expect(page()).toContain("Not now.");
  });

  it("can have limits of their own, or go back to the default", async () => {
    answer({ saveGrant: { id: "g1" }, deleteGrant: true });
    await openApp("/admin");
    await press("Open Bia Lima");
    expect(field("Saved scenarios").value).toBe("99");
    expect(page()).toContain("Own limit. The default is 30");
    expect(isDisabled("Restore the default of saved simulations")).toBe(true);
    await setNumber("Saved simulations", "70");
    await press("Restore the default of saved scenarios");
    await press("Save limits");
    expect(asked("saveGrant")).toEqual([
      { grant: { email: "bia@example.com", ...own, maxSavedRuns: 70 } },
    ]);
    await press("Restore the defaults");
    await press("Save limits");
    expect(asked("deleteGrant")).toEqual([{ id: "g1" }]);
  });
});

describe("guaranteed accounts", () => {
  it("are given by email", async () => {
    answer({ saveGrant: { id: "g2" } });
    await openApp("/admin");
    expect(page()).toContain("saved scenarios 99");
    await type("Email to invite", "Bia@example.com");
    expect(page()).toContain("This person already has one.");
    expect(isDisabled("Invite")).toBe(true);
    await type("Email to invite", " Caio@Example.com ");
    await press("Invite");
    expect(asked("saveGrant")).toEqual([
      { grant: { email: "caio@example.com", ...own } },
    ]);
    expect(field("Email to invite").value).toBe("");
  });

  it("are taken only after asking", async () => {
    answer({
      deleteGrant: refusal("NOT_FOUND", "It was not found, or was deleted."),
    });
    await openApp("/admin");
    await press("Remove bia@example.com");
    expect(page()).toContain("Remove bia@example.com?");
    await press("Keep it");
    expect(asked("deleteGrant")).toEqual([]);
    await press("Remove bia@example.com");
    await press("Remove");
    expect(asked("deleteGrant")).toEqual([{ id: "g1" }]);
    expect(page()).toContain("It was not found, or was deleted.");
  });
});

it("changes the limits of the system", async () => {
  answer({ changeLimits: true });
  await openApp("/admin");
  expect(page()).toContain("8 now");
  expect(page()).toContain("12 started");
  expect(isDisabled("Save limits")).toBe(true);
  await setNumber("Accounts", "120");
  await press("Save limits");
  expect(asked("changeLimits")).toEqual([
    { limits: { ...inUse.limits, maxAccounts: 120 } },
  ]);
  await press("Use the original ones");
  await press("Save limits");
  expect(asked("changeLimits").at(-1)).toEqual({ limits: defaults });
});

describe("features", () => {
  const open = async () => {
    await openApp("/admin");
    await press("Change Emails");
  };

  it("go to a part of the people, with some always in or out", async () => {
    answer({ changeFeature: true });
    await open();
    expect(page()).toContain("On for everyone, by Ada on");
    expect(isDisabled("Save")).toBe(true);
    await press("A percentage");
    await setNumber("Percentage of the people", "27");
    await type("Always have it", "bi");
    await press("Add bia@example.com");
    await type("Never have it", "bia@example.com");
    expect(page()).toContain("This person is in the other list.");
    await type("Never have it", "Caio@example.com");
    await press("Add");
    await press("Save");
    expect(asked("changeFeature")).toEqual([
      {
        key: "emails",
        rules: {
          isOn: true,
          rollout: "percentage",
          percentage: 25,
          people: ["bia@example.com"],
          excludedPeople: ["caio@example.com"],
        },
      },
    ]);
    expect(page()).not.toContain("Who has it");
  });

  it("are turned off for everyone, without losing who had them", async () => {
    const some = {
      ...emails,
      rollout: "users" as const,
      people: ["bia@example.com", "caio@example.com"],
    };
    answer({
      features: [some],
      featureChanges: [],
      changeFeature: refusal("FLAGS_UNAVAILABLE", "Not now."),
    });
    await open();
    expect(page()).toContain("On for 2 chosen people");
    expect(page()).toContain("It was never turned on.");
    await press("Remove caio@example.com");
    await press("Turned on");
    expect(page()).toContain("Off for everyone");
    await press("Save");
    expect(asked("changeFeature")[0].rules).toMatchObject({
      isOn: false,
      people: ["bia@example.com"],
    });
    expect(page()).toContain("Not now.");
  });
});

describe("what waits for an answer", () => {
  beforeEach(() =>
    answer({ publicationRequests: [request], decidePublication: true })
  );

  it("is approved", async () => {
    await openApp("/admin");
    expect(page()).toContain(
      "People want to show these algorithms to everyone."
    );
    expect(page()).toContain("It has no paper.");
    answer({ publicationRequests: [] });
    await press("Approve");
    expect(asked("decidePublication")).toEqual([
      { requestId: "q1", approved: true, reason: "" },
    ]);
    expect(page()).not.toContain("Looks for the closest");
  });

  it("is refused, saying why", async () => {
    await openApp("/admin");
    await press("Refuse");
    expect(page()).toContain("Refuse Closest?");
    await type("Why", "It never ends");
    await press("Refuse");
    expect(asked("decidePublication")).toEqual([
      { requestId: "q1", approved: false, reason: "It never ends" },
    ]);
    expect(page()).not.toContain("Refuse Closest?");
  });

  it("says when another admin already answered", async () => {
    answer({
      decidePublication: refusal("CONFLICT", "It was already answered."),
    });
    await openApp("/admin");
    await press("Approve");
    expect(page()).toContain("It was already answered.");
    expect(asked("publicationRequests").length).toBeGreaterThan(1);
  });
});

it("shows one part at a time on a phone, first what waits", async () => {
  answer({ publicationRequests: [request] });
  await openApp("/admin", { width: WIDTHS.phone });
  expect(page()).toContain("Waiting for your answer");
  await press("People");
  expect(page()).toContain("Guaranteed accounts");
  expect(page()).not.toContain("Waiting for your answer");
  await press("Limits");
  expect(page()).toContain("Limits of the system");
  await press("Features");
  expect(page()).toContain("On for everyone");
  answer({ algorithm: refusal("NOT_FOUND") });
  await press("Requests");
  await press("Read the code");
  expect(address()).toBe("/algorithms/a1");
});
