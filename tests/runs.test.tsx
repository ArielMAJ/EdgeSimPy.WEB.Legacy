import {
  WIDTHS,
  address,
  all,
  ana,
  answer,
  asked,
  choose,
  field,
  file,
  isDisabled,
  key,
  names,
  openApp,
  page,
  press,
  pressAt,
  refusal,
  settle,
  storedFile,
  type,
  until,
  useApp,
} from "./helpers/app";
import {
  algorithm,
  city,
  examples,
  run,
  scenario,
  summary,
  trace,
} from "./helpers/data";

const phone = { width: WIDTHS.phone };
const link = (name: string) => ({
  ...scenario(),
  downloadUrl: `https://files.test/${name}`,
});
const waiting = () =>
  run({ status: "created", summary: null, createdAt: "2026-01-01T00:00:00Z" });

describe("the list of simulations", () => {
  useApp();
  beforeEach(() => answer({ algorithms: examples }));
  const thea = run({ id: "r2", algorithm: "thea", algorithmId: "thea" });

  it("starts someone new with a city that is ready", async () => {
    answer({
      createScenario: {
        scenario: { id: "s9" },
        uploadUrl: "https://files.test/new.json",
      },
      completeScenario: true,
      scenario: link("new.json"),
    });
    await openApp();
    expect(page()).toContain("Getting started");
    answer({ scenarios: [scenario({ id: "s9", name: "Example city" })] });
    await press("Use the example city");
    expect(asked("createScenario")[0].input.name).toBe("Example city");
    expect(JSON.parse(storedFile("new.json")!).User.length).toBeGreaterThan(0);
    const [done] = asked("completeScenario");
    expect(done.id).toBe("s9");
    expect(done.sizeBytes).toBe(storedFile("new.json")!.length);
    expect(address()).toBe("/runs/new?scenarioId=s9");
  });

  it("doesn't leave a city without its file behind", async () => {
    answer({
      createScenario: {
        scenario: { id: "s9" },
        uploadUrl: "https://nowhere.test/new.json",
      },
      deleteScenario: true,
    });
    await openApp();
    await press("Use the example city");
    expect(page()).toContain("The file could not be saved. Please try again.");
    expect(asked("deleteScenario")).toEqual([{ id: "s9" }]);
    await press("Create a scenario");
    expect(address()).toBe("/scenarios/new");
  });

  it("says who to ask when there is no room for the city", async () => {
    answer({
      createScenario: refusal(
        "LIMIT_REACHED",
        "You can save up to 1 scenario. Delete one to make room."
      ),
      systemOwner: {
        name: "Ada",
        email: "ada@example.com",
        donationUrl: "https://give.test",
      },
    });
    const opened = jest.spyOn(window, "open").mockReturnValue(null);
    await openApp();
    await press("Use the example city");
    expect(page()).toContain("You can save up to 1 scenario.");
    expect(page()).toContain("Request credits");
    await press("Support on GitHub");
    expect(opened.mock.calls[0][0]).toBe("https://give.test/");
    await press("View the guide");
    expect(address()).toBe("/guide");
  });

  it.each(Object.entries(WIDTHS))(
    "shows the results on a %s",
    async (_, width) => {
      answer({
        run: refusal("NOT_FOUND"),
        runs: [
          run(),
          run({ id: "r3", status: "failed", error: "x", summary: null }),
          run({
            id: "r4",
            algorithm: "a1",
            algorithmName: "Closest",
            algorithmVersion: 2,
            mine: false,
            ownerName: "Bia",
            visibility: "public",
          }),
        ],
      });
      await openApp("/", { width });
      expect(page()).toContain("Ignis v1 on Lab");
      expect(page()).toContain("80%");
      expect(page()).toContain("Closest v2 on Lab");
      expect(page()).toContain("by Bia");
      expect(page()).toContain("Failed");
      expect(page().includes("20.5 ms")).toBe(width === WIDTHS.computer);
      await press(/^\d+%Ignis v1 on Lab/);
      expect(address()).toBe("/runs/r1");
    }
  );

  it("marks two and compares them", async () => {
    answer({
      runs: [run(), thea],
      run: ({ id }: { id: string }) =>
        id === "r1"
          ? run()
          : {
              ...thea,
              summary: { ...summary, lateRequests: 5, averageDelay: null },
            },
    });
    await openApp();
    await press("Select Ignis v1 on Lab to compare");
    expect(page()).toContain("Select one more to compare.");
    expect(isDisabled("Compare 1")).toBe(true);
    await press("Select Thea v1 on Lab to compare");
    expect(page()).toContain("2 simulations selected.");
    await press("Compare 2");
    expect(decodeURIComponent(address())).toBe("/compare?ids=r1,r2");
    expect(page()).toContain("85% (best)");
    expect(page()).toContain("5% (best)");
    expect(page()).toContain("None");
    // Everything else is the same, so nothing is better
    expect(page().match(/\(best\)/g)).toHaveLength(2);
    await press("Back");
    expect(address()).toBe("/");
  });

  it("clears the marks", async () => {
    answer({ runs: [run(), thea] });
    await openApp();
    await press("Select Ignis v1 on Lab to compare");
    await press("Select Ignis v1 on Lab to compare");
    expect(page()).not.toContain("Select one more");
    await press("Select Ignis v1 on Lab to compare");
    await press("Clear");
    expect(page()).not.toContain("Select one more");
  });

  it("warns when what is compared was not the same", async () => {
    answer({
      run: ({ id }: { id: string }) =>
        run({ id, scenarioId: id, summary: { ...summary, moves: id.length } }),
    });
    await openApp("/compare?ids=r1,r22", phone);
    expect(page()).toContain("are not directly comparable");
    expect(page()).not.toContain("(best)");
  });

  it("needs two that can still be seen to compare", async () => {
    answer({
      run: ({ id }: { id: string }) =>
        id === "r1" ? run() : refusal("NOT_FOUND"),
    });
    await openApp("/compare?ids=r1,gone");
    expect(page()).toContain("Select at least two simulations");
    await openApp("/compare");
    expect(page()).toContain("Select at least two simulations");
  });

  it("suggests what to do next", async () => {
    answer({ runs: [run()], scenarios: [scenario()], scenario: link("a") });
    await openApp();
    await press("Simulate with Thea");
    expect(address()).toBe("/runs/new?scenarioId=s1&algorithm=thea");
    answer({
      runs: [run(), thea],
      run: ({ id }: { id: string }) => run({ id }),
    });
    await openApp();
    expect(page()).toContain("Compare the algorithms");
    await press("Compare results");
    expect(address()).toContain("/compare?ids=");
  });

  it("looks for the ones of others", async () => {
    answer({
      runs: ({ scope, search }: Record<string, string>) =>
        scope === "public" && !search
          ? [run({ mine: false, ownerName: "Bia" })]
          : [],
    });
    await openApp();
    await press("Shared with me");
    expect(page()).toContain("Items shared with your email appear here.");
    await press("Public");
    expect(page()).toContain("by Bia");
    await type("Search by name or owner", " lab ");
    expect(asked("runs").at(-1)).toMatchObject({
      scope: "public",
      search: "lab",
    });
    expect(page()).toContain("No results for “lab”.");
    expect(names("[role=radio]")).not.toContain("All");
  });

  it("says when the list couldn't be read, and tries again", async () => {
    answer({ runs: refusal("NOT_FOUND") });
    await openApp();
    expect(page()).toContain("Content unavailable");
    answer({ currentUser: { ...ana, isEmailConfirmed: false } });
    await openApp();
    expect(page()).toContain("confirm your email using the link");
  });
});

describe("a new simulation", () => {
  useApp();
  const mine = algorithm();
  beforeEach(() => {
    file("lab.json", JSON.stringify(city()));
    answer({
      algorithms: examples,
      scenarios: [
        scenario(),
        scenario({ id: "s2", name: "Plaza", mine: false, ownerName: "Bia" }),
        scenario({ id: "s3", name: "Empty", ready: false }),
      ],
      scenario: link("lab.json"),
      savedAlgorithms: [
        mine,
        algorithm({ id: "a2", name: "Far", mine: false, ownerName: "Bia" }),
      ],
      algorithmVersions: [3, 2, 1].map((number) => ({
        number,
        note: number === 2 ? "Faster" : "",
        createdAt: null,
      })),
    });
  });
  const created = () => {
    let count = 0;
    answer({
      createRun: () => ({ id: `n${++count}` }),
      startRun: true,
      run: waiting(),
    });
  };

  it.each(Object.entries(WIDTHS))("starts one on a %s", async (_, width) => {
    created();
    await openApp("/runs/new?scenarioId=s2", { width });
    expect(find("Scenario")).toContain("Plaza, by Bia");
    expect(page()).toContain("Cost: 1. Balance: 5 credits.");
    await press("More: Steps");
    await press("Start simulation");
    expect(asked("createRun")).toEqual([
      {
        input: {
          scenarioId: "s2",
          algorithm: "ignis",
          maxSteps: 61,
          seed: 428956419,
          stopWhenPlaced: false,
        },
      },
    ]);
    expect(asked("startRun")).toEqual([{ id: "n1" }]);
    expect(address()).toBe("/runs/n1");
  });
  const find = (list: string) =>
    names("[role=button]").find((name) => name.startsWith(`${list}: `));

  it("starts many, with the versions and options that were chosen", async () => {
    created();
    await openApp("/runs/new");
    await press("Ignis");
    expect(isDisabled("Start simulation")).toBe(true);
    await press("Thea");
    await choose("Add algorithm or version", "Closest");
    await choose("Add algorithm or version", "Closest");
    expect(
      names("[role=button]").filter((name) => name.startsWith("Version of"))
    ).toEqual([
      "Version of Closest: Version 3",
      "Version of Closest: Version 2 Faster",
    ]);
    await choose("Version of Closest", "Version 1");
    await choose("Add algorithm or version", "Far, by Bia");
    await press("Remove Far");
    await choose("Scenario", "Lab");
    await press("More options");
    await type("Seed", "7");
    field("Seed").dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await settle();
    await press("Stop when all services are placed");
    await press("Start 3 simulations");
    expect(
      asked("createRun").map(({ input }) => [
        input.algorithm,
        input.algorithmVersion,
        input.seed,
        input.stopWhenPlaced,
      ])
    ).toEqual([
      ["thea", undefined, 7, true],
      ["a1", 3, 7, true],
      ["a1", 1, 7, true],
    ]);
    expect(address()).toBe("/");
  });

  it("creates all or none", async () => {
    let count = 0;
    answer({
      createRun: () =>
        count++ ? refusal("BAD_USER_INPUT", "No.") : { id: "n1" },
      deleteRun: true,
    });
    await openApp("/runs/new");
    await press("Thea");
    await press("Start 2 simulations");
    expect(asked("deleteRun")).toEqual([{ id: "n1" }]);
    expect(asked("startRun")).toEqual([]);
    expect(page()).toContain("No.");
    expect(address()).toBe("/runs/new");
  });

  it("shows what was refused at the start, and who to ask", async () => {
    answer({
      createRun: { id: "n1" },
      startRun: refusal(
        "NO_CREDITS",
        "You have no credits available. Each simulation uses one credit."
      ),
    });
    await openApp("/runs/new");
    await press("Start simulation");
    expect(page()).toContain("You have no credits available.");
    expect(page()).toContain("Contact: Ada.");
  });

  it.each([
    [
      "credits",
      { usage: { credits: 0 } },
      "Insufficient balance: 1 credit required, 0 available.",
    ],
    [
      "room at the same time",
      { usage: { credits: 9, runsAtOnce: { used: 0, limit: 0 } } },
      "Up to 0 simulations can run at the same time.",
    ],
    [
      "a confirmed email",
      { currentUser: { ...ana, isEmailConfirmed: false } },
      "Confirm your email to start.",
    ],
  ])("needs %s", async (_, answers, text) => {
    const usage = { used: 1, limit: 10 };
    answer(
      "usage" in answers
        ? {
            usage: {
              scenarios: usage,
              algorithms: usage,
              savedRuns: usage,
              runsAtOnce: usage,
              ...answers.usage,
            },
          }
        : answers
    );
    await openApp("/runs/new");
    expect(page()).toContain(text);
    expect(isDisabled("Start simulation")).toBe(true);
  });

  it("keeps what was chosen when the page closes, until it is discarded", async () => {
    await openApp("/runs/new");
    await press("Thea");
    window.dispatchEvent(new Event("pagehide"));
    await openApp("/runs/new");
    expect(page()).toContain("Your unsaved changes were restored");
    expect(names("[role=checkbox][aria-checked=true]")).toEqual([
      "Ignis",
      "Thea",
    ]);
    await press("Discard changes");
    expect(names("[role=checkbox][aria-checked=true]")).toEqual(["Ignis"]);
    await openApp("/runs/new");
    expect(page()).not.toContain("Your unsaved changes were restored");
    // Not for who comes to simulate something else
    await openApp("/runs/new", { account: 8 });
    expect(page()).not.toContain("Your unsaved changes were restored");
  });

  it("starts from the first steps without any city", async () => {
    answer({ scenarios: [] });
    await openApp("/runs/new", phone);
    expect(page()).toContain("Getting started");
  });
});

describe("a simulation", () => {
  useApp();
  beforeEach(() => {
    file("trace.json", JSON.stringify(trace()));
    file("metrics.json", "[1]");
    answer({
      algorithms: examples,
      run: run(),
      runFiles: {
        traceUrl: "https://files.test/trace.json",
        metricsUrl: "https://files.test/metrics.json",
      },
    });
  });
  const stepNow = () => /Step (\d) of 3/.exec(page())?.[1];

  it("is followed step by step", async () => {
    await openApp("/runs/r1");
    expect(page()).toContain("Ignis v1 on Lab");
    expect(page()).toContain("Service 1 is being prepared on server 1");
    expect(stepNow()).toBe("1");
    expect(isDisabled("Previous step")).toBe(true);
    await press("Next step");
    expect(stepNow()).toBe("2");
    expect(page()).toContain("Service 2 is migrating from server 1 to 2");
    expect(page()).toContain("1 on time, 1 late, 0 waiting");
    expect(page()).toContain("22.5 ms");
    await press("Next step");
    expect(page()).toContain("No services were placed or migrated.");
    expect(isDisabled("Next step")).toBe(true);
    await press("Previous event");
    expect(stepNow()).toBe("2");
    await press("Next event");
    expect(stepNow()).toBe("3");
    expect(isDisabled("Next event")).toBe(true);
  });

  it("goes with the keys, but not while someone writes", async () => {
    await openApp("/runs/r1");
    await key(document.body, "ArrowRight");
    expect(stepNow()).toBe("2");
    await key(document.body, "ArrowLeft");
    expect(stepNow()).toBe("1");
    await press("Algorithm's notes");
    await key(field("Find in this step"), "ArrowRight");
    expect(stepNow()).toBe("1");
    await key(document.body, " ");
    expect(names("[role=button]")).toContain("Pause");
  });

  it("plays until the end, and again from the start", async () => {
    await openApp("/runs/r1");
    await press("5 steps per second");
    await press("Play");
    await until(() => expect(stepNow()).toBe("3"));
    await settle();
    expect(names("[role=button]")).toContain("Play");
    await press("Play");
    await until(() => expect(stepNow()).toBe("2"));
    await press("Pause");
  });

  it("follows a user, a service and a server", async () => {
    await openApp("/runs/r1");
    await press("Next step");
    await press("Service 2 is migrating from server 1 to 2");
    expect(page()).toContain("Running on server 1, migrating to server 2.");
    expect(page()).toContain("video, requires 9 CPU and 512 MB");
    expect(page()).toContain(
      "Step 2: Service 2 is migrating from server 1 to 2"
    );
    await press("Follow 2");
    expect(page()).toContain("User 2");
    expect(page()).toContain("At place 2, 0");
    expect(page()).toContain("40 of 30, over the limit");
    expect(page()).toContain("The request crosses 1 network link.");
    await press("Previous step");
    expect(page()).toContain("No application in use.");
    await press("Follow 2");
    expect(page()).toContain("Not assigned to a server.");
    await press("Next step");
    await press("Next step");
    expect(page()).toContain("Running on server 2.");
    await press("Step 2: Service 2 is migrating from server 1 to 2");
    expect(stepNow()).toBe("2");
    await press("Follow 1");
    expect(page()).toContain("Server 1");
    expect(page()).toContain("E5430, 150 W");
    expect(page()).toContain("11 of 8, over the limit");
    expect(page()).toContain("Running 2 services");
    await press("Previous step");
    expect(page()).toContain("Running 0 services");
    expect(page()).toContain("In preparation");
    await press("Follow 1");
    expect(page()).toContain("In preparation on server 1.");
    await press("Follow 1");
    expect(page()).toContain("Its services are not yet available.");
    await press("Next step");
    expect(page()).toContain("Served from the same place.");
    await press("Stop following");
    expect(page()).toContain("Events in step 2");
  });

  it("follows what is pressed on the map", async () => {
    await openApp("/runs/r1");
    await press("Next step");
    const click = async (it: Element) => {
      it.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await settle();
    };
    const map = all("svg[aria-label^='Map with']")[0];
    await click(map.querySelector("[aria-label^='Server 1']")!);
    expect(page()).toContain("E5430, 150 W");
    // The users are the last ones drawn
    await click([...map.querySelectorAll("circle")].at(-1)!);
    expect(page()).toMatch(/At place \d, 0/);
    await click(map.querySelector("rect")!);
    expect(page()).toContain("Events in step 2");
  });

  it("goes to where the lines and the charts are pressed", async () => {
    await openApp("/runs/r1");
    const labelled = (text: RegExp) =>
      all("[aria-label]").find((it) => text.test(it.ariaLabel ?? ""))!;
    // 400 wide, with 30 for the names
    await pressAt(labelled(/^Service timeline/), 390, 25);
    expect(stepNow()).toBe("3");
    expect(page()).toContain("Service 2");
    await press("In order");
    await pressAt(labelled(/^Service timeline/), 10, 5);
    expect(stepNow()).toBe("3");
    expect(page()).toContain("Service 1");
    await pressAt(labelled(/^Average delay/), 220);
    expect(stepNow()).toBe("2");
    const track = labelled(/^Step$/);
    await pressAt(track, 0);
    expect(stepNow()).toBe("1");
    // With the keyboard there is no place to go to
    const wrong = jest.spyOn(console, "error").mockImplementation(() => {});
    await key(labelled(/^Average delay/), "Enter");
    expect(stepNow()).toBe("1");
    expect(wrong).not.toHaveBeenCalled();
  });

  it("shows what the algorithm wrote", async () => {
    await openApp("/runs/r1");
    await press("Algorithm's notes");
    expect(page()).toContain("[Agent 1] Chose server 1");
    expect(page()).not.toContain("[STEP 1]");
    expect(page()).toContain("1 agent took no action in this step.");
    await type("Find in this step", "agent 9");
    expect(page()).toContain("No results found.");
    await press("Next step");
    expect(page()).toContain("No records in this step.");
    expect(page()).toContain("4 additional lines were not stored.");
  });

  it("shows one thing at a time on a phone", async () => {
    await openApp("/runs/r1", phone);
    expect(page()).toContain("Events in step 1");
    await press("Services");
    expect(page()).toContain("Service placement over time");
    await press("Charts");
    expect(page()).toContain("Edge CPU usage");
    expect(page()).not.toContain("Events in step");
    await press("Notes");
    expect(page()).toContain("Find in this step");
  });

  it("saves the numbers, or says why not", async () => {
    let saved: Blob | undefined;
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => ((saved = blob), "blob:x"),
      revokeObjectURL: () => {},
    });
    const clicked: string[] = [];
    jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        clicked.push(this.download);
      });
    await openApp("/runs/r1");
    await press("Raw data");
    expect(clicked).toEqual(["ignis-r1-metrics.json"]);
    expect(saved!.size).toBe(3);
    file("metrics.json", undefined);
    await press("Raw data");
    expect(page()).toContain("The file could not be downloaded.");
  });

  it("opens the code and the city, and simulates again", async () => {
    answer({
      algorithm: examples[0],
      algorithmCode: { code: "x = 1", number: 1 },
      scenario: link("a"),
      scenarios: [scenario()],
    });
    await openApp("/runs/r1");
    await press("Open the code");
    expect(address()).toBe("/algorithms/ignis?version=1");
    await press("Back");
    await press("Open the scenario");
    expect(address()).toBe("/scenarios/s1");
    await press("Back");
    await press("Simulate again");
    expect(address()).toBe("/runs/new?scenarioId=s1&algorithm=ignis&version=1");
  });

  it("is deleted only after asking", async () => {
    answer({ deleteRun: refusal("INTERNAL", "Not now.") });
    await openApp("/runs/r1");
    await press("Delete simulation");
    expect(page()).toContain("Delete this simulation?");
    await press("Cancel");
    expect(asked("deleteRun")).toEqual([]);
    await press("Delete simulation");
    await press("Delete simulation");
    expect(page()).toContain("Not now.");
    answer({ deleteRun: true });
    await press("Delete simulation");
    expect(asked("deleteRun")).toEqual([{ id: "r1" }, { id: "r1" }]);
    expect(address()).toBe("/");
  });

  it("can't be deleted by who only sees it", async () => {
    answer({ run: run({ mine: false, ownerName: "Bia" }) });
    await openApp("/runs/r1", phone);
    expect(names("[role=button]")).not.toContain("Delete simulation");
    expect(names("[role=button]")).toContain("Copy link");
  });

  it("can be started by hand, and shows up when it ends", async () => {
    answer({ run: waiting(), startRun: true });
    await openApp("/runs/r1", phone);
    expect(page()).toContain("If the simulation does not start automatically");
    answer({ run: run({ status: "running", summary: null }) });
    await press("Start simulation");
    expect(asked("startRun")).toEqual([{ id: "r1" }]);
    expect(page()).toContain("You may leave this page.");
    answer({ run: run() });
    await until(() => expect(page()).toContain("Events in step 1"));
  });

  it("says why it couldn't start", async () => {
    answer({
      run: waiting(),
      startRun: refusal(
        "NO_CREDITS",
        "You have no credits available. Each simulation uses one credit."
      ),
    });
    await openApp("/runs/r1");
    await press("Start simulation");
    expect(page()).toContain("You have no credits available.");
    expect(page()).toContain("Request credits");
  });

  it("says why it failed, and opens the line of the code", async () => {
    answer({
      run: run({
        status: "failed",
        summary: null,
        error: "Line 4: division by zero",
      }),
      algorithm: examples[0],
      algorithmCode: { code: "a\nb\nc\nd = 1 / 0", number: 1 },
    });
    await openApp("/runs/r1");
    expect(page()).toContain("Line 4: division by zero");
    await press("Open line 4");
    expect(address()).toBe("/algorithms/ignis?version=1&line=4");
    answer({ run: run({ status: "failed", summary: null }) });
    await openApp("/runs/r1");
    expect(page()).toContain(
      "The simulation failed. No details are available."
    );
  });
});
