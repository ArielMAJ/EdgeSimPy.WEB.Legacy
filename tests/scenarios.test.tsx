import * as DocumentPicker from "expo-document-picker";
import {
  WIDTHS,
  address,
  all,
  answer,
  asked,
  choose,
  field,
  file,
  find,
  isDisabled,
  names,
  openApp,
  page,
  press,
  refusal,
  settle,
  storedFile,
  type,
  until,
  useApp,
} from "./helpers/app";
import { buildScenario, DEFAULT_SETTINGS } from "../src/lib/scenario/build";
import { city, scenario } from "./helpers/data";

/** Is also a place, but not one of the city */
const CLOUD = 1;
const phone = { width: WIDTHS.phone };
const FILE = "lab.json";
const link = { ...scenario(), downloadUrl: `https://files.test/${FILE}` };

/** Leaves a field, which is when a number is taken */
const leave = async (name: string) => {
  field(name).dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  await settle();
};
const setNumber = async (name: string, value: string) => {
  await type(name, value);
  await leave(name);
};
const canSave = () =>
  answer({
    updateScenario: { id: "s1" },
    replaceScenarioFile: { uploadUrl: "https://files.test/saved.json" },
    createScenario: {
      scenario: { id: "s2" },
      uploadUrl: "https://files.test/saved.json",
    },
    completeScenario: true,
  });
const saved = () => JSON.parse(storedFile("saved.json")!);
/** The circles of the map, which are its places */
const places = () =>
  all("svg [role=button], svg g, svg circle").filter(
    (it) => it.getAttribute("r") === "24"
  );
const openPlace = async (index: number) => {
  places()[index].dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await settle();
};
const pick = (name: string, text: string) =>
  jest.spyOn(DocumentPicker, "getDocumentAsync").mockResolvedValue({
    canceled: false,
    assets: [
      { name, uri: "", lastModified: 0, file: { text: async () => text } },
    ],
  } as never);

describe("the list of scenarios", () => {
  useApp();
  beforeEach(() => {
    file(FILE, JSON.stringify(city()));
    answer({ scenario: link, scenarios: [scenario()] });
  });

  it("shows each one, to open or simulate", async () => {
    await openApp("/scenarios");
    expect(page()).toContain("6 servers, 3 users");
    expect(page()).toContain("Six servers");
    await press("Simulate");
    expect(address()).toBe("/runs/new?scenarioId=s1");
    await openApp("/scenarios", phone);
    await press(/^Lab/);
    expect(address()).toBe("/scenarios/s1");
    expect(page()).toContain("Places across");
    await press("Back");
    expect(address()).toBe("/scenarios");
  });

  it("can't simulate one without its file", async () => {
    answer({ scenarios: [scenario({ ready: false })] });
    await openApp("/scenarios");
    expect(page()).toContain("Its file was never uploaded");
    expect(isDisabled("Simulate")).toBe(true);
    expect(asked("scenario")).toEqual([]);
  });

  it("deletes one only after asking", async () => {
    answer({ deleteScenario: refusal("INTERNAL", "Not now.") });
    await openApp("/scenarios");
    await press("Delete Lab");
    await press("Keep it");
    expect(asked("deleteScenario")).toEqual([]);
    await press("Delete Lab");
    await press("Delete scenario");
    expect(page()).toContain("Not now.");
    answer({ deleteScenario: true, scenarios: [] });
    await press("Delete scenario");
    expect(asked("deleteScenario").at(-1)).toEqual({ id: "s1" });
    expect(page()).toContain("Start here");
    expect(page()).not.toContain("Six servers");
  });

  it("reads every page of a long list", async () => {
    answer({
      scenarios: ({ offset }: { offset: number }) =>
        offset
          ? [scenario({ id: "last", name: "The last" })]
          : Array.from({ length: 100 }, (_, id) => scenario({ id: `m${id}` })),
    });
    await openApp("/scenarios");
    expect(page()).toContain("The last");
    // Drawing each one is a file to download
    expect(asked("scenario").length).toBeLessThanOrEqual(12);
  });
});

describe("changing a scenario", () => {
  useApp();
  beforeEach(() => {
    file(FILE, JSON.stringify(city()));
    answer({ scenario: link });
    canSave();
  });

  it("changes its name, saves it and goes back to the list", async () => {
    await openApp("/scenarios/s1");
    expect(field("Name").value).toBe("Lab");
    await type("Name", " Harbor ");
    await type("Description", "By the sea");
    await until(() => expect(page()).toContain("Not saved yet."));
    await press("Save");
    expect(asked("updateScenario")).toEqual([
      { id: "s1", input: { name: "Harbor", description: "By the sea" } },
    ]);
    expect(saved()).toEqual(city());
    const { counts, sizeBytes } = asked("completeScenario")[0];
    expect(sizeBytes).toBe(storedFile("saved.json")!.length);
    expect(counts).toContainEqual({ type: "User", count: 20 });
    expect(address()).toBe("/scenarios");
    // Nothing is left to bring back
    await openApp("/scenarios/s1");
    expect(page()).not.toContain("These are your changes");
  });

  it("needs a name, and keeps what was written when it can't be saved", async () => {
    answer({
      replaceScenarioFile: refusal(
        "NOT_FOUND",
        "It was not found, or was deleted."
      ),
    });
    await openApp("/scenarios/s1");
    await type("Name", " ");
    expect(isDisabled("Save")).toBe(true);
    await type("Name", "Harbor");
    await press("Save");
    expect(page()).toContain("It was not found, or was deleted.");
    expect(field("Name").value).toBe("Harbor");
    expect(address()).toBe("/scenarios/s1");
  });

  it("brings back what wasn't saved, or discards it", async () => {
    await openApp("/scenarios/s1");
    await type("Name", "Harbor");
    await until(() =>
      expect(page()).toContain("A draft stays in this browser")
    );
    await openApp("/scenarios/s1");
    expect(page()).toContain("These are your changes from before");
    expect(field("Name").value).toBe("Harbor");
    await press("Discard them");
    expect(field("Name").value).toBe("Lab");
    // It was changed somewhere else since
    await type("Name", "Harbor");
    window.dispatchEvent(new Event("pagehide"));
    answer({ scenario: { ...link, updatedAt: "2026-12-24T10:00:00Z" } });
    await openApp("/scenarios/s1");
    expect(field("Name").value).toBe("Lab");
  });

  it("warns when this browser can't keep a draft", async () => {
    await openApp("/scenarios/s1");
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Full");
    });
    await type("Name", "Harbor");
    await until(() =>
      expect(page()).toContain("this browser can't keep a draft")
    );
  });

  it("makes a copy of the one of someone else", async () => {
    answer({ scenario: { ...link, mine: false, ownerName: "Bia" } });
    await openApp("/scenarios/s1");
    expect(page()).toContain("This scenario is by Bia.");
    await press("Save");
    expect(asked("updateScenario")).toEqual([]);
    expect(asked("createScenario")[0].input.name).toBe("Lab");
    expect(asked("completeScenario")[0].id).toBe("s2");
  });

  it("adds a server and a user to a place, and undoes it", async () => {
    await openApp("/scenarios/s1");
    expect(page()).toContain("Tap a place on the map");
    const { EdgeServer, BaseStation } = city();
    const taken = EdgeServer.map(({ attributes }) =>
      String(attributes.coordinates)
    );
    const index = BaseStation.findIndex(
      ({ attributes }) => !taken.includes(String(attributes.coordinates))
    );
    const at = BaseStation[index].attributes.coordinates;
    await openPlace(index);
    expect(page()).toContain(`Place ${at.join(", ")}`);
    await press("A server");
    await choose("Server model", /^E5645/);
    await press("Add server");
    await press("A user");
    await press("More: CPU their service needs");
    await setNumber("Delay they accept (ms)", "25");
    await press("Add user");
    await press("Save");
    const { EdgeServer: servers, User: users, Service: services } = saved();
    expect(servers).toHaveLength(EdgeServer.length + 1);
    expect(servers.at(-1).attributes).toMatchObject({
      coordinates: at,
      model_name: "E5645",
    });
    expect(users.at(-1).attributes.coordinates).toEqual(at);
    expect(Object.values(users.at(-1).attributes.delay_slas)).toEqual([25]);
    expect(services.at(-1).attributes.cpu_demand).toBe(3);
  });

  it("undoes one change at a time", async () => {
    await openApp("/scenarios/s1");
    expect(isDisabled("Undo")).toBe(true);
    await openPlace(0);
    await press("Add user");
    await press("Add user");
    await press("Undo");
    await press("Undo");
    expect(isDisabled("Undo")).toBe(true);
    await press("Save");
    expect(saved()).toEqual(city());
  });

  it("changes its size, and brings back what was in the places", async () => {
    await openApp("/scenarios/s1");
    await press("Less: Places across");
    expect(page()).toContain("What was in the places you removed moved");
    await press("More: Places across");
    expect(page()).not.toContain("What was in the places you removed moved");
    await press("Less: Places down");
    await press("Save");
    expect(saved().BaseStation).toHaveLength(12 + CLOUD);
    expect(saved().User).toHaveLength(20);
  });

  it("is the same city after becoming smaller and growing back", async () => {
    await openApp("/scenarios/s1");
    await press("Less: Places across");
    await press("Less: Places across");
    await press("More: Places across");
    await press("More: Places across");
    await press("Save");
    expect(saved().User).toEqual(city().User);
    expect(saved().EdgeServer).toEqual(city().EdgeServer);
  });

  it("changes a user: where it starts, and whether it walks", async () => {
    await openApp("/scenarios/s1");
    const user = city().User[0].attributes;
    await press("All");
    await press(/^Users 1id 1/);
    expect(page()).toContain("User 1");
    expect(find(/^Starts at: /).ariaLabel).toContain(
      user.coordinates.join(", ")
    );
    await choose("Starts at", "Place 0, 0");
    await press("Stays there");
    await press("Save changes");
    await press("Save");
    const [changed] = saved().User;
    expect(changed.attributes.coordinates).toEqual([0, 0]);
    expect(new Set(changed.attributes.coordinates_trace.map(String)).size).toBe(
      1
    );
  });

  it("changes any part of an item", async () => {
    await openApp("/scenarios/s1");
    await press("All");
    await choose("Type", /^Servers/);
    await press(/^Servers 1id 1/);
    await type("CPU", "x");
    expect(page()).toContain("Write a number");
    await type("CPU", "99");
    await press("Connections");
    await choose("Base station", "BaseStation 3");
    await press("Save changes");
    await press("Save");
    const [server] = saved().EdgeServer;
    expect(server.attributes.cpu).toBe(99);
    expect(server.relationships.base_station).toEqual({
      class: "BaseStation",
      id: 3,
    });
  });

  it("changes an item as JSON, only when it is right", async () => {
    await openApp("/scenarios/s1");
    await press("All");
    await choose("Type", /^Servers/);
    await press(/^Servers 1id 1/);
    await press("JSON");
    const text = field("Item as JSON").value;
    await type("Item as JSON", "{");
    await press("Save changes");
    expect(page()).toContain("This is not valid JSON.");
    await type("Item as JSON", text.replace('"id": 1,', '"id": 5,'));
    await press("Form");
    expect(page()).toContain("Keep the id 1");
    await type(
      "Item as JSON",
      text.replace(/"coordinates": \[[^\]]*\]/, '"coordinates": 3')
    );
    await press("Save changes");
    expect(page()).toContain("must be two numbers");
    await type("Item as JSON", text.replace(/"cpu": \d+/, '"cpu": 77'));
    await press("Form");
    expect(field("CPU").value).toBe("77");
    await press("Save changes");
    await press("Save");
    expect(saved().EdgeServer[0].attributes.cpu).toBe(77);
  });

  it("finds an item, and removes it", async () => {
    await openApp("/scenarios/s1");
    await press("All");
    await type("Search", "id 20");
    expect(
      names("[role=button]").filter((name) => name.startsWith("Users ")).length
    ).toBe(1);
    await press(/^Users 20/);
    await press("Remove");
    expect(page()).toContain("Nothing matches.");
    await press("Save");
    expect(saved().User).toHaveLength(19);
  });

  it("shows many items little by little", async () => {
    await openApp("/scenarios/s1");
    await press("Random");
    await setNumber("Users", "60");
    await press("Draw a new city like this");
    await press("Map");
    await press("All");
    const shown = () =>
      names("[role=button]").filter((name) => /^Users \d/.test(name)).length;
    expect(shown()).toBe(50);
    await press("Show more (10 left)");
    expect(shown()).toBe(60);
  });

  it("explains the problems and opens what has them", async () => {
    const broken = city();
    broken.EdgeServer[0].relationships.base_station = {
      class: "BaseStation",
      id: 999,
    };
    file(FILE, JSON.stringify(broken));
    await openApp("/scenarios/s1");
    expect(page()).toContain("under Issues to save it.");
    expect(isDisabled("Save")).toBe(true);
    await press(/^Issues \d/);
    expect(page()).toContain("mentions BaseStation 999, which doesn't exist.");
    await press("Open EdgeServer 1");
    await press("Connections");
    expect(find(/^Base station: /).ariaLabel).toContain(
      "BaseStation 999, which doesn't exist"
    );
    await choose("Base station", "BaseStation 1");
    await press("Save changes");
    expect(isDisabled("Save")).toBe(false);
  });

  it("opens a file in its place, or a link", async () => {
    await openApp("/scenarios/s1");
    await press("Open a file");
    pick("bad.json", "[");
    await press("Choose a file");
    expect(page()).toContain("This file is not valid JSON.");
    const other = buildScenario({ ...DEFAULT_SETTINGS, users: 3 });
    pick("Other.json", JSON.stringify(other));
    await press("Choose a file");
    expect(field("Name").value).toBe("Lab");
    await press("Open a file");
    expect(isDisabled("Open link")).toBe(true);
    await type("Or its link", "https://files.test/none.json");
    await press("Open link");
    expect(page()).toContain("The file could not be downloaded.");
    await press("Close");
    await press("Save");
    expect(saved().User).toHaveLength(3);
  });

  it("downloads it with its name", async () => {
    const files: string[] = [];
    Object.assign(URL, {
      createObjectURL: () => "blob:x",
      revokeObjectURL() {},
    });
    jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        files.push(this.download);
      });
    await openApp("/scenarios/s1");
    await type("Name", "São Luís, 2!");
    await press("Download");
    expect(files).toEqual(["São-Luís-2-.json"]);
  });

  it("opens a place over the map on a phone", async () => {
    await openApp("/scenarios/s1", phone);
    await openPlace(0);
    expect(page()).toContain("Add here");
    await press("Add user");
    await press("Close");
    expect(page()).not.toContain("Add here");
    await press("Closer");
    await press("See all of it");
    expect(names("[role=button]")).not.toContain("See all of it");
    expect(isDisabled("Farther")).toBe(true);
  });

  it("says when it isn't there any more", async () => {
    answer({ scenario: refusal("NOT_FOUND") });
    await openApp("/scenarios/s1");
    expect(page()).toContain("You can't open this");
    file(FILE, undefined);
    answer({ scenario: link });
    await openApp("/scenarios/s1");
    await until(
      () => expect(page()).toContain("The file could not be downloaded."),
      9000
    );
    file(FILE, JSON.stringify(city()));
    await press("Try again");
    expect(field("Name").value).toBe("Lab");
  }, 15000);
});

describe("a new scenario", () => {
  useApp();
  beforeEach(canSave);

  it("is drawn at random, again with each answer, and saved", async () => {
    await openApp("/scenarios/new");
    expect(page()).toContain("The city is drawn again as you change these.");
    await press("Less: Servers");
    await setNumber("Users", "30");
    await press("Has a cloud");
    await press("None");
    await press("Light");
    await press("High");
    // Going back is to before the first answer
    await press("Undo");
    expect(isDisabled("Undo")).toBe(true);
    // What was undone is not lost by an answer, only by asking for it
    await setNumber("Users", "30");
    expect(page()).toContain("Choosing here doesn't change your city yet.");
    await press("Draw a new city like this");
    await setNumber("Servers", "4");
    await press("Save");
    expect(asked("createScenario")[0].input).toEqual({
      name: "My city",
      description: "",
    });
    expect(saved().User).toHaveLength(30);
    expect(saved().EdgeServer).toHaveLength(4);
    expect(address()).toBe("/scenarios");
  });

  it("draws only a part again", async () => {
    await openApp("/scenarios/new");
    await press("Where users are");
    expect(page()).toContain("This makes a whole new city");
    await setNumber("Users", "9");
    await press("Save");
    const { User, EdgeServer } = saved();
    expect(User).toHaveLength(20);
    expect(EdgeServer).toEqual(city().EdgeServer);
    expect(User).not.toEqual(city().User);
  });

  it("draws everything again", async () => {
    await openApp("/scenarios/new");
    await press("Draw everything again");
    await press("Save");
    expect(saved().EdgeServer).not.toEqual(city().EdgeServer);
  });

  it("takes the name of the file that is opened", async () => {
    await openApp("/scenarios/new");
    pick("Porto.json", JSON.stringify(city()));
    await press("Open a file");
    await press("Choose a file");
    expect(field("Name").value).toBe("Porto");
    expect(page()).toContain("Places across");
    jest
      .spyOn(DocumentPicker, "getDocumentAsync")
      .mockResolvedValue({ canceled: true, assets: null });
    await press("Open a file");
    await press("Choose a file");
    expect(page()).toContain("If you already use EdgeSimPy");
  });
});
