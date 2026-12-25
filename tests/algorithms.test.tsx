import { EditorView } from "@codemirror/view";
import * as DocumentPicker from "expo-document-picker";
import {
  WIDTHS,
  address,
  all,
  ana,
  answer,
  asked,
  choose,
  drag,
  field,
  find,
  isDisabled,
  key,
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
import { algorithm, examples } from "./helpers/data";
import { says } from "./helpers/ruff";

const phone = { width: WIDTHS.phone };
const CODE = "a = 1\nb = 2\nc = 3\n";
const versions = [3, 2, 1].map((number) => ({
  number,
  note: number === 2 ? "Faster" : "",
  createdAt: "2026-12-20T10:00:00Z",
}));
const paper = {
  url: "https://doi.org/10.1/x",
  title: "Near is better",
  authors: "Ana and Bia",
  abstract: "Long ".repeat(60),
};
const publication = {
  id: "p1",
  status: "pending" as const,
  paper,
  reason: null,
  askedAt: "2026-12-20T10:00:00Z",
};

const editor = () => EditorView.findFromDOM(all(".cm-editor")[0])!;
const code = () => editor().state.doc.toString();
const write = async (text: string) => {
  const { state } = editor();
  editor().dispatch({
    changes: { from: 0, to: state.doc.length, insert: text },
  });
  await settle();
};
const problem = (message: string, code: string | null, row = 2) => ({
  code,
  message,
  start_location: { row, column: 1 },
  end_location: { row, column: 3 },
});
const pick = (name: string, text: string) =>
  jest.spyOn(DocumentPicker, "getDocumentAsync").mockResolvedValue({
    canceled: false,
    assets: [
      { name, uri: "", lastModified: 0, file: { text: async () => text } },
    ],
  } as never);

const setUp = () => {
  says(() => []);
  answer({
    algorithms: examples,
    savedAlgorithms: [algorithm()],
    algorithm: algorithm(),
    algorithmVersions: versions,
    algorithmCode: ({ version }: { version: number }) => ({
      number: version,
      code: version === 3 ? CODE : CODE.replace("2", `2${version}`),
    }),
    checkAlgorithm: [],
  });
};

describe("the list of algorithms", () => {
  useApp();
  beforeEach(setUp);

  it("shows mine and the ones that came with the app", async () => {
    await openApp("/algorithms");
    expect(page()).toContain("Looks for the closest server");
    expect(page()).toContain("They came with the system.");
    await press("Public");
    expect(page()).not.toContain("They came with the system.");
    await press("Mine");
    await press(/^Closest/);
    expect(address()).toBe("/algorithms/a1");
  });

  it("begins with nothing", async () => {
    answer({ savedAlgorithms: [], algorithms: [] });
    await openApp("/algorithms", phone);
    expect(page()).toContain("You have nothing here yet.");
    await press("New algorithm");
    expect(address()).toBe("/algorithms/new");
  });
});

describe("a new algorithm", () => {
  useApp();
  beforeEach(setUp);
  beforeEach(() =>
    answer({ createAlgorithm: algorithm({ id: "a9", latestVersion: 1 }) })
  );

  it("is written here and saved", async () => {
    await openApp("/algorithms/new");
    expect(code()).toContain("def algorithm(parameters)");
    await type("Name", "Mine");
    await type("Description", "Mine too");
    await write("x = 1");
    await press("Save version");
    expect(asked("createAlgorithm")).toEqual([
      { input: { name: "Mine", description: "Mine too", code: "x = 1" } },
    ]);
    expect(address()).toBe("/algorithms/a9");
    await openApp("/algorithms/new");
    expect(page()).not.toContain("These are your changes");
  });

  it("needs a name", async () => {
    await openApp("/algorithms/new");
    await type("Name", " ");
    await press("Save version");
    expect(page()).toContain("Give it a name first.");
    expect(asked("createAlgorithm")).toEqual([]);
  });

  it("starts from an example, and brings back what was written", async () => {
    answer({ algorithmCode: { number: 1, code: "ignis = 1" } });
    await openApp("/algorithms/new");
    await write("mine = 1");
    await press("Ignis");
    expect(code()).toBe("ignis = 1");
    expect(page()).toContain("The code you had changed was replaced.");
    await press("Bring it back");
    expect(code()).toBe("mine = 1");
    expect(page()).not.toContain("The code you had changed was replaced.");
    await press("Ignis");
    await press("Simulate");
    expect(asked("createAlgorithm")[0].input).toMatchObject({
      basedOn: "Ignis",
      code: "ignis = 1",
    });
    expect(address()).toBe("/runs/new?algorithm=a9&version=1");
  });

  it("starts from a file, which gives it a name", async () => {
    await openApp("/algorithms/new");
    pick("nearest.py", "n = 1");
    await press("My file");
    expect(code()).toBe("n = 1");
    expect(field("Name").value).toBe("nearest");
    await type("Name", "Better name");
    pick("other.py", "n = 2");
    await press("Simple");
    await press("My file");
    expect(code()).toBe("n = 2");
    expect(field("Name").value).toBe("Better name");
  });

  it("says when an example couldn't be read, and keeps the code", async () => {
    answer({
      algorithmCode: refusal("NOT_FOUND", "It was not found, or was deleted."),
    });
    await openApp("/algorithms/new");
    await write("mine = 1");
    await press("Ignis");
    expect(page()).toContain("It was not found, or was deleted.");
    expect(code()).toBe("mine = 1");
  });

  it("says who to ask when there is no room", async () => {
    answer({
      createAlgorithm: refusal(
        "LIMIT_REACHED",
        "You can save up to 1 algorithm. Delete one to make room."
      ),
    });
    await openApp("/algorithms/new");
    await press("Save version");
    expect(page()).toContain("You can save up to 1 algorithm.");
    expect(page()).toContain("Get more credits");
  });

  it("brings back a draft, or discards it", async () => {
    await openApp("/algorithms/new");
    await write("mine = 1");
    window.dispatchEvent(new Event("pagehide"));
    await openApp("/algorithms/new");
    expect(code()).toBe("mine = 1");
    expect(page()).toContain("These are your changes from before");
    await press("Discard them");
    expect(code()).toContain("def algorithm(parameters)");
  });

  it("packs the draft of a big code, to fit in the browser", async () => {
    const big = `x = "${"far ".repeat(500)}"\n`.repeat(60);
    await openApp("/algorithms/new");
    await write(big);
    window.dispatchEvent(new Event("pagehide"));
    const kept = Object.keys(localStorage).find((name) =>
      name.includes("draft")
    )!;
    expect(localStorage.getItem(kept)!.length).toBeLessThan(10_000);
    await openApp("/algorithms/new");
    expect(code()).toBe(big);
  });
});

describe("the code of an algorithm", () => {
  useApp();
  beforeEach(setUp);

  it("is saved as a new version, with what changed", async () => {
    answer({ saveAlgorithmVersion: algorithm({ latestVersion: 4 }) });
    await openApp("/algorithms/a1");
    expect(isDisabled("Save version")).toBe(true);
    expect(page()).toContain("Saved");
    await write(CODE.replace("2", "9"));
    expect(page()).toContain("Not saved yet");
    await key(document.body, "s", { ctrlKey: true });
    expect(page()).toContain("Save version 4");
    expect(page()).toContain("Lines: +1 −1");
    await type("What changed", "Nine");
    await press("Save version");
    expect(asked("saveAlgorithmVersion")).toEqual([
      {
        id: "a1",
        input: {
          code: CODE.replace("2", "9"),
          note: "Nine",
          basedOnVersion: 3,
        },
      },
    ]);
    expect(page()).toContain("v4");
    expect(isDisabled("Save version")).toBe(true);
  });

  it("is saved before it is simulated", async () => {
    answer({ saveAlgorithmVersion: algorithm({ latestVersion: 4 }) });
    await openApp("/algorithms/a1");
    await key(document.body, "Enter", { metaKey: true });
    expect(address()).toBe("/runs/new?algorithm=a1&version=3");
    await press("Back");
    await write("x = 1");
    await press("Simulate");
    await press("Save and simulate");
    expect(address()).toBe("/runs/new?algorithm=a1&version=4");
  });

  it("says when there is a newer one, and keeps what was written", async () => {
    answer({
      saveAlgorithmVersion: refusal(
        "CONFLICT",
        "There is a newer version of this algorithm, saved somewhere else. Copy your changes and open it again."
      ),
    });
    await openApp("/algorithms/a1");
    await write("x = 1");
    await press("Save version");
    await press("Save version");
    expect(page()).toContain("There is a newer version of this algorithm");
    await press("Close");
    expect(code()).toBe("x = 1");
  });

  it("brings back what wasn't saved", async () => {
    await openApp("/algorithms/a1");
    await write("x = 1");
    window.dispatchEvent(new Event("pagehide"));
    await openApp("/algorithms/a1");
    expect(code()).toBe("x = 1");
    await press("Discard them");
    expect(code()).toBe(CODE);
  });

  it("shows its problems, and goes to their lines", async () => {
    says(() => [
      problem("Undefined name x", "F821"),
      problem("Unused import", "F401", 3),
    ]);
    answer({
      checkAlgorithm: [
        {
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 2,
          code: "import",
          name: "os",
          message: "no",
        },
      ],
    });
    await openApp("/algorithms/a1");
    await until(() => expect(page()).toContain("3 problems"));
    expect(page()).toContain("The module os can't be used here.");
    expect(isDisabled("Simulate")).toBe(true);
    await press(/^Unused import/);
    expect(page()).toContain("Line 3, column 1");
    await press("3 problems");
    expect(page()).not.toContain("Unused import");
    says(() => []);
    answer({ checkAlgorithm: [] });
    await write("x = 1");
    await until(() => expect(page()).toContain("No problems"));
    expect(isDisabled("Simulate")).toBe(false);
  });

  it("doesn't say the same error twice", async () => {
    says(() => [problem("Expected an expression", null)]);
    answer({
      checkAlgorithm: [
        {
          line: 2,
          column: 1,
          endLine: 2,
          endColumn: 2,
          code: "syntax",
          name: null,
          message: "invalid syntax",
        },
      ],
    });
    await openApp("/algorithms/a1");
    await until(() => expect(asked("checkAlgorithm")).toHaveLength(1));
    await settle();
    expect(page()).toContain("1 problem");
    expect(page()).not.toContain("invalid syntax");
  });

  it("is tidied, unless it has errors", async () => {
    await openApp("/algorithms/a1");
    await press("Format");
    expect(names("[role=button]")).toContain("Already tidy");
    await write("x=1");
    await press(/^(Format|Already tidy)$/);
    expect(code()).toBe("x = 1");
    expect(names("[role=button]")).toContain("Formatted");
    await write("!!");
    await press(/^Format/);
    expect(page()).toContain("Fix the errors before formatting.");
    await until(() => expect(names("[role=button]")).toContain("Format"));
  });

  it("changes its height, and keeps it", async () => {
    await openApp("/algorithms/a1");
    const grip = () => find("Height of the editor", "[role=slider]");
    const height = () => Number(grip().getAttribute("aria-valuenow"));
    const best = height();
    await key(grip(), "ArrowDown");
    expect(height()).toBe(best + 60);
    await drag(grip(), [{ y: 40 }, { y: 100 }]);
    expect(height()).toBe(best + 160);
    await openApp("/algorithms/a1");
    expect(height()).toBe(best + 160);
    await drag(grip(), [{ y: -9000 }]);
    expect(height()).toBe(240);
    await drag(grip(), []);
    await drag(grip(), []);
    expect(height()).toBe(best);
  });

  it("uses the whole screen, until Escape", async () => {
    await openApp("/algorithms/a1", phone);
    await press("Use the whole screen");
    expect(names("[role=slider]")).toEqual([]);
    await key(document.body, "Escape");
    expect(names("[role=button]")).toContain("Use the whole screen");
    expect(names("[role=slider]")).toEqual(["Height of the editor"]);
  });

  it("can't be changed by others, who can copy it", async () => {
    answer({
      algorithm: algorithm({
        mine: false,
        ownerName: "Bia",
        license: "MIT",
        sourceUrl: "https://code.test/x",
        basedOn: "Ignis v1",
      }),
      createAlgorithm: algorithm({ id: "a9" }),
    });
    const opened = jest.spyOn(window, "open").mockReturnValue(null);
    await openApp("/algorithms/a1");
    expect(names("[role=button]")).not.toContain("Save version");
    expect(page()).toContain("This algorithm isn't yours");
    expect(page()).toContain("Based on Ignis v1");
    await press("Its license is MIT. Open the source");
    expect(opened).toHaveBeenCalled();
    await press("Make a copy");
    expect(asked("createAlgorithm")[0].input).toEqual({
      name: "Copy of Closest",
      description: "Looks for the closest server",
      code: CODE,
      note: "Copy of Closest v3",
      basedOn: "Closest v3",
    });
    expect(address()).toBe("/algorithms/a9");
    expect(page()).toContain("This is your own copy, made from Closest v3.");
  });

  it.each([
    ["of someone else", { mine: false }, "a1"],
    ["that comes with the app", { isExample: true }, "a1"],
  ])("saves what changed in one %s as a copy", async (_, changes, id) => {
    answer({
      algorithm: algorithm(changes),
      createAlgorithm: algorithm({ id: "a9", latestVersion: 1 }),
    });
    await openApp(`/algorithms/${id}`);
    expect(isDisabled("Save as my copy")).toBe(true);
    await write("x = 1");
    await press("Save as my copy");
    expect(page()).toContain("Closest stays as it is.");
    expect(field("Name of your copy").value).toBe("Copy of Closest");
    await type("Name of your copy", "Mine");
    await type("What changed", "faster");
    await press("Save as my copy");
    expect(asked("saveAlgorithmVersion")).toEqual([]);
    expect(asked("createAlgorithm")).toEqual([
      {
        input: {
          name: "Mine",
          description: "Looks for the closest server",
          code: "x = 1",
          note: "Changed from Closest v3: faster",
          basedOn: "Closest v3",
        },
      },
    ]);
    expect(address()).toBe("/algorithms/a9");
    expect(page()).toContain("The original didn't change.");
  });

  it("simulates what changed in the one of someone else with the copy", async () => {
    answer({
      algorithm: algorithm({ mine: false }),
      createAlgorithm: algorithm({ id: "a9", latestVersion: 1 }),
    });
    await openApp("/algorithms/a1");
    await write("x = 1");
    await press("Simulate");
    await press("Save my copy and simulate");
    expect(address()).toBe("/runs/new?algorithm=a9&version=1");
  });

  it("copies an older version of someone else", async () => {
    answer({
      algorithm: algorithm({ mine: false }),
      createAlgorithm: algorithm({ id: "a9" }),
    });
    await openApp("/algorithms/a1?version=1");
    expect(names("[role=button]")).not.toContain("Bring this version back");
    await press("Make a copy");
    expect(asked("createAlgorithm")[0].input).toMatchObject({
      code: CODE.replace("2", "21"),
      basedOn: "Closest v1",
    });
  });

  it("doesn't open a license from a strange address", async () => {
    answer({
      algorithm: algorithm({
        mine: false,
        license: "MIT",
        sourceUrl: "javascript:alert(1)",
      }),
    });
    await openApp("/algorithms/a1");
    expect(page()).toContain("MIT");
    expect(names("[role=link]").join()).not.toContain("Its license");
  });

  it("opens in the line that failed", async () => {
    await openApp("/algorithms/a1?version=3&line=2");
    await until(() => expect(page()).toContain("Line 2, column 1"));
  });
});

describe("the history of an algorithm", () => {
  useApp();
  beforeEach(setUp);

  it.each(Object.entries(WIDTHS))(
    "compares two versions on a %s",
    async (_, width) => {
      await openApp("/algorithms/a1", { width });
      await press("History");
      expect(page()).toContain("Version 3");
      expect(page()).toContain("Lines: +1 −1");
      const layout = () =>
        all("[data-testid]").map(({ dataset }) => dataset.testid);
      expect(layout()).toEqual([
        width === WIDTHS.phone ? "diff-inline" : "diff-split",
      ]);
      await press("Inline");
      expect(layout()).toEqual(["diff-inline"]);
      await choose("Compare with", /^v1/);
      expect(
        asked("algorithmCode")
          .map(({ version }) => version)
          .sort()
      ).toEqual([1, 2, 3]);
      await press(/^v1/);
      expect(page()).toContain("The first version");
      await press("Open this version");
      expect(address()).toBe("/algorithms/a1?version=1");
      expect(page()).toContain("This is version 1. The last one is 3.");
      expect(editor().state.readOnly).toBe(true);
      await press("Open the last one");
      expect(address()).toBe("/algorithms/a1");
    }
  );

  it("says when two are the same", async () => {
    answer({ algorithmCode: { number: 1, code: CODE } });
    await openApp("/algorithms/a1");
    await press("History");
    expect(page()).toContain("These two are the same.");
  });

  it("brings an old one back", async () => {
    answer({
      saveAlgorithmVersion: refusal(
        "CONFLICT",
        "There is a newer version of this algorithm."
      ),
    });
    await openApp("/algorithms/a1?version=1");
    await press("Bring this version back");
    expect(page()).toContain("There is a newer version");
    answer({ saveAlgorithmVersion: algorithm({ latestVersion: 4 }) });
    await press("Bring this version back");
    expect(asked("saveAlgorithmVersion").at(-1)).toEqual({
      id: "a1",
      input: {
        code: CODE.replace("2", "21"),
        note: "Version 1 again",
        basedOnVersion: 3,
      },
    });
    expect(address()).toBe("/algorithms/a1");
  });
});

describe("what its owner can do", () => {
  useApp();
  beforeEach(setUp);

  it("changes the name and the description", async () => {
    answer({ updateAlgorithm: refusal("INTERNAL", "Not now.") });
    await openApp("/algorithms/a1");
    await press("Name and description");
    await type("Name", "");
    expect(isDisabled("Save")).toBe(true);
    await type("Name", "Nearest");
    await press("Save");
    expect(page()).toContain("Not now.");
    answer({ updateAlgorithm: algorithm({ name: "Nearest" }) });
    await press("Save");
    expect(asked("updateAlgorithm").at(-1)).toEqual({
      id: "a1",
      input: { name: "Nearest", description: "Looks for the closest server" },
    });
    expect(page()).not.toContain("Not now.");
    expect(page()).toContain("Nearest");
  });

  it("deletes it only after asking", async () => {
    answer({ deleteAlgorithm: true });
    await openApp("/algorithms/a1", phone);
    await press("Delete algorithm");
    expect(page()).toContain("Delete Closest?");
    expect(asked("deleteAlgorithm")).toEqual([]);
    await press("Delete algorithm");
    expect(asked("deleteAlgorithm")).toEqual([{ id: "a1" }]);
    expect(address()).toBe("/algorithms");
  });

  it("tells an admin that everyone sees what comes with the app", async () => {
    answer({
      currentUser: { ...ana, isAdmin: true },
      algorithm: { ...examples[0], mine: true },
    });
    await openApp("/algorithms/ignis");
    expect(page()).toContain("It comes with the app.");
    expect(names("[role=button]")).not.toContain("Delete algorithm");
    expect(names("[role=button]")).not.toContain("Save version");
    expect(names("[role=button]")).toContain("Save as my copy");
  });
});

describe("sharing", () => {
  useApp();
  beforeEach(setUp);
  beforeEach(() =>
    answer({
      sharing: { visibility: "private", emails: ["bia@example.com"] },
      share: ({ input }: { input: object }) => input,
      publication: null,
    })
  );

  it("adds and removes people", async () => {
    await openApp("/algorithms/a1");
    await press("Share");
    expect(asked("sharing")).toEqual([{ kind: "algorithm", id: "a1" }]);
    await type("Email of the person", "caio");
    expect(isDisabled("Add")).toBe(true);
    await type("Email of the person", " Caio@Example.com");
    await press("Add");
    expect(field("Email of the person").value).toBe("");
    await press("Remove bia@example.com");
    // What was typed and not added is still what they want
    await type("Email of the person", "davi@example.com");
    await press("Save");
    expect(asked("share")).toEqual([
      {
        kind: "algorithm",
        id: "a1",
        input: {
          visibility: "private",
          emails: ["caio@example.com", "davi@example.com"],
        },
      },
    ]);
    expect(page()).not.toContain("Who can see it");
  });

  it("copies the link", async () => {
    const written: string[] = [];
    Object.assign(navigator, {
      clipboard: { writeText: async (text: string) => void written.push(text) },
    });
    answer({ algorithm: algorithm({ mine: false }) });
    await openApp("/algorithms/a1");
    await press("Copy link");
    expect(written).toEqual([`${window.location.origin}/algorithms/a1`]);
    expect(names("[role=button]")).toContain("Link copied");
  });

  it("asks an admin to show it to everyone, with its paper", async () => {
    answer({
      paper: { ...paper, url: "https://doi.org/10.1/found" },
      askToPublish: publication,
    });
    await openApp("/algorithms/a1");
    await press("Share");
    await press("Everyone here");
    expect(isDisabled("Fill in")).toBe(true);
    await type("Link or DOI", "10.1/x");
    await press("Fill in");
    expect(asked("paper")).toEqual([{ link: "10.1/x" }]);
    expect(field("Title").value).toBe("Near is better");
    await type("Authors", "Ana");
    await press("Ask to publish");
    expect(asked("askToPublish")).toEqual([
      {
        id: "a1",
        paper: { ...paper, url: "https://doi.org/10.1/found", authors: "Ana" },
      },
    ]);
    expect(page()).toContain("Waiting for an admin");
    await press("OK");
    expect(page()).not.toContain("Waiting for an admin");
  });

  it("says when the paper wasn't found", async () => {
    answer({
      paper: refusal(
        "NOT_FOUND",
        "We didn't find this paper. Check the link, or write the details by hand."
      ),
    });
    await openApp("/algorithms/a1");
    await press("Share");
    await press("Everyone here");
    await type("Link or DOI", "x");
    await press("Fill in");
    expect(page()).toContain("We didn't find this paper.");
  });

  it("shows what is waiting, to change or give up", async () => {
    answer({
      publication,
      giveUpPublishing: true,
      algorithm: algorithm({ isWaiting: true, paper }),
    });
    await openApp("/algorithms/a1");
    expect(page()).toContain("Waiting for an admin to show it to everyone.");
    await press("Share");
    await press("Everyone here");
    expect(page()).toContain("An admin still has to answer.");
    await press("Change it");
    expect(field("Title").value).toBe("Near is better");
    await press("Close");
    await press("Share");
    await press("Everyone here");
    answer({
      publication: { ...publication, status: "refused", reason: "No title" },
    });
    await press("Cancel the request");
    expect(asked("giveUpPublishing")).toEqual([{ id: "a1" }]);
    expect(page()).toContain("An admin didn't approve it: No title");
  });

  it("publishes at once when an admin asks", async () => {
    answer({
      currentUser: { ...ana, isAdmin: true },
      askToPublish: { ...publication, status: "approved" },
    });
    await openApp("/algorithms/a1");
    await press("Share");
    await press("Everyone here");
    await press("Publish");
    expect(page()).toContain("Everyone can see it now");
  });

  it("lets an admin hide what isn't theirs", async () => {
    answer({
      currentUser: { ...ana, isAdmin: true },
      algorithm: algorithm({ mine: false, visibility: "public" }),
    });
    await openApp("/algorithms/a1");
    await press("Share");
    await press("Make it private");
    expect(asked("share")).toEqual([
      {
        kind: "algorithm",
        id: "a1",
        input: { visibility: "private", emails: [] },
      },
    ]);
  });

  it("opens the paper, with all of its text", async () => {
    answer({ algorithm: algorithm({ paper }) });
    const opened = jest.spyOn(window, "open").mockReturnValue(null);
    await openApp("/algorithms/a1");
    await press(/^Paper: /);
    await press("Read all");
    expect(names("[role=button]")).toContain("Show less");
    await press("Open the paper");
    expect(opened.mock.calls[0][0]).toBe(paper.url);
  });
});
