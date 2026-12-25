/// <reference types="node" />
import { readFileSync } from "node:fs";
import i18n from "../src/i18n";
import { settings } from "../src/lib/settings-storage.web";
import { themePreference } from "../src/lib/theme";
import {
  WIDTHS,
  address,
  all,
  answer,
  asked,
  choose,
  drag,
  file,
  find,
  key,
  names,
  openApp,
  page,
  press,
  refusal,
  settle,
  until,
  useApp,
} from "./helpers/app";
import { city, scenario } from "./helpers/data";

const phone = { width: WIDTHS.phone };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

useApp();

describe("the menu", () => {
  it.each(Object.entries(WIDTHS))(
    "goes to every page on a %s",
    async (_, width) => {
      await openApp("/", { width });
      const tabs = [
        "Scenarios",
        "Algorithms",
        "Guide",
        "Account",
        "Simulations",
      ];
      for (const tab of tabs) {
        find(tab, "[role=tab]").click();
        await settle();
        expect(address()).toBe(
          tab === "Simulations" ? "/" : `/${tab.toLowerCase()}`,
        );
        expect(all("[role=tab][aria-selected=true]")).toHaveLength(1);
      }
    },
  );

  it("opens about, and comes back", async () => {
    await openApp("/guide");
    await press("About this app");
    expect(page()).toContain("Our own algorithm, from this paper.");
    await press("Back");
    expect(address()).toBe("/guide");
    // Opened by its address, there is nothing to go back to
    await openApp("/about", phone);
    await press("Back");
    expect(address()).toBe("/account");
  });
});

describe("the account", () => {
  it("shows what is used, and where the credits went", async () => {
    answer({
      creditHistory: [
        {
          id: "1",
          amount: 10,
          reason: "welcome",
          createdAt: "2026-12-01T10:00:00Z",
        },
        {
          id: "2",
          amount: -1,
          reason: "run",
          createdAt: "2026-12-02T10:00:00Z",
        },
      ],
    });
    await openApp("/guide");
    await press("5 credits left. See your account.");
    expect(page()).toContain("First credits");
    expect(page()).toContain("+10");
    expect(page()).toContain("1 of 10");
    expect(page()).toContain("Talk to Ada.");
  });

  it("has no credits to show to an admin", async () => {
    const free = { used: 3, limit: null };
    answer({
      usage: {
        credits: null,
        scenarios: free,
        algorithms: free,
        savedRuns: free,
        runsAtOnce: free,
      },
    });
    await openApp("/account", phone);
    expect(page()).toContain("You are an admin, so you have no limits");
    expect(page()).not.toContain("credits left");
    expect(page()).not.toContain("Get more credits");
  });

  it("shows what it can when a part fails", async () => {
    answer({ usage: refusal("NOT_FOUND") });
    await openApp("/account");
    expect(page()).toContain("ana@example.com");
  });
});

describe("the guide", () => {
  it("explains the words of each part", async () => {
    await openApp("/guide");
    expect(page()).toContain("What each word means");
    const before = page();
    await press("The results");
    expect(page()).not.toBe(before);
    await press("Simulate a city");
    expect(address()).toBe("/runs/new");
  });

  it("brings back the tips that were closed", async () => {
    answer({ showAllTips: true });
    await openApp("/algorithms");
    expect(page()).toContain("Write your own algorithm");
    await press("Got it, hide this");
    expect(page()).not.toContain("Write your own algorithm");
    expect(asked("closeTip")).toEqual([{ tip: "algorithms" }]);
    await press("Guide");
    await press("Show the tips I closed");
    expect(names("[role=button]")).not.toContain("Show the tips I closed");
    await press("Algorithms");
    expect(page()).toContain("Write your own algorithm");
  });

  it("takes to the account the tips that this browser had closed", async () => {
    localStorage.setItem("edgesimpy.hidden-hints", "algorithms,<b>");
    await openApp("/algorithms");
    expect(asked("closeTip")).toEqual([{ tip: "algorithms" }]);
    expect(page()).not.toContain("Write your own algorithm");
  });

  it("explains a word where it is", async () => {
    await openApp("/algorithms");
    await press("What is this? Algorithm");
    expect(all("[aria-live=polite]").at(-1)!.textContent).toMatch(
      /^Algorithm.{20}/,
    );
    await press("Close");
    expect(
      all("[aria-live=polite]")
        .map((it) => it.textContent)
        .join(),
    ).not.toMatch(/^Algorithm/);
  });
});

describe("the language", () => {
  it("changes everything, and stays", async () => {
    await openApp("/guide");
    await press("Language and appearance");
    await choose("Language", "Português");
    expect(page()).toContain("Idioma e aparência");
    expect(document.documentElement.lang).toBe("pt-BR");
    expect(localStorage.getItem("edgesimpy.language")).toBe("pt-BR");
    await press("Fechar");
    await press("Cenários");
    expect(page()).toContain("Comece aqui");
    await i18n.changeLanguage("es");
    await openApp("/scenarios");
    expect(page()).not.toContain("Start here");
  });
});

describe("light and dark", () => {
  const isDark = () => find("Dark mode").ariaChecked === "true";

  it("changes with a press anywhere on the switch, and stays", async () => {
    await openApp("/guide");
    expect(isDark()).toBe(false);
    await press("Dark mode");
    expect(isDark()).toBe(true);
    expect(localStorage.getItem("edgesimpy.theme")).toBe("dark");
    expect(document.documentElement.classList).toContain("changing");
    await press("Dark mode");
    expect(isDark()).toBe(false);
    await key(find("Dark mode"), " ");
    expect(isDark()).toBe(true);
  });

  it("can follow the device", async () => {
    themePreference.save("dark");
    await openApp("/account");
    expect(isDark()).toBe(true);
    await press("Automatic");
    expect(localStorage.getItem("edgesimpy.theme")).toBe("device");
    expect(isDark()).toBe(false);
  });
});

describe("what another website asks for", () => {
  /** What runs before the page is drawn */
  const start = () => {
    const page = readFileSync("public/index.html", "utf8");
    const from = page.indexOf("<script>") + "<script>".length;
    new Function(page.slice(from, page.indexOf("</script>")))();
  };

  it("is for this visit, until somebody chooses", async () => {
    await settings.save("edgesimpy.theme", "light");
    history.replaceState(null, "", "/guide?theme=dark&language=es&page=2");
    start();
    expect(document.documentElement.dataset.mode).toBe("dark");
    expect(location.search).toBe("?page=2");
    expect(await settings.read("edgesimpy.theme")).toBe("dark");
    expect(await settings.read("edgesimpy.language")).toBe("es");
    expect(localStorage.getItem("edgesimpy.theme")).toBe("light");
    await settings.save("edgesimpy.theme", "light");
    expect(await settings.read("edgesimpy.theme")).toBe("light");
  });
});

/** 400 wide with three options, so each one takes 133 */
describe("options that are dragged", () => {
  const chosen = () => names("[role=radio][aria-checked=true]");
  const bar = () => find("Appearance", "[role=radiogroup]");
  const open = () => openApp("/account");
  beforeEach(() => themePreference.save("device"));

  it("choose before they are let go", async () => {
    await open();
    expect(chosen()).toEqual(["Automatic"]);
    await drag(bar(), [{ x: 20 }, { x: 100, wait: 200 }], { letsGo: false });
    expect(chosen()).toEqual(["Light"]);
    document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  });

  it("go back when they were dragged too little", async () => {
    await open();
    await drag(bar(), [{ x: 20 }, { x: 60, wait: 400 }]);
    expect(chosen()).toEqual(["Automatic"]);
  });

  it("move one with a quick flick", async () => {
    await open();
    await drag(bar(), [
      { x: 20, wait: 5 },
      { x: 60, wait: 0 },
    ]);
    expect(chosen()).toEqual(["Light"]);
  });

  it("go on to the last one, and no further", async () => {
    await open();
    await drag(bar(), [{ x: 20 }, { x: 140 }, { x: 900, wait: 200 }]);
    expect(chosen()).toEqual(["Dark"]);
  });

  it("aren't chosen by passing over them", async () => {
    const saved = jest.spyOn(themePreference, "save");
    await open();
    await drag(bar(), [
      { x: 20, wait: 5 },
      { x: 140, wait: 10 },
      { x: 270, wait: 200 },
    ]);
    expect(saved.mock.calls).toEqual([["dark"]]);
  });

  it("don't move when the page is scrolled over them", async () => {
    await open();
    await drag(bar(), [
      { x: 5, y: 60 },
      { x: 40, y: 200, wait: 300 },
    ]);
    expect(chosen()).toEqual(["Automatic"]);
  });

  it("still answer to a press after a drag", async () => {
    await open();
    await drag(bar(), [{ x: 20 }, { x: 140, wait: 200 }]);
    await wait(10);
    await press("Dark");
    expect(chosen()).toEqual(["Dark"]);
  });
});

describe("the map on a phone", () => {
  it("is moved only when it is closer", async () => {
    file("lab.json", JSON.stringify(city()));
    answer({
      scenario: { ...scenario(), downloadUrl: "https://files.test/lab.json" },
    });
    await openApp("/scenarios/s1", phone);
    const map = all("svg").at(-1)!;
    const place = () =>
      (map.closest("[style*=transform]") as HTMLElement).style.transform;
    const start = place();
    await drag(map, [{ x: -20 }, { x: -60 }]);
    expect(place()).toBe(start);
    await press("Closer");
    await press("Closer");
    const closer = place();
    expect(closer).not.toBe(start);
    await drag(map, [{ x: -20 }, { x: -60 }]);
    expect(place()).not.toBe(closer);
    await press("See all of it");
    expect(place()).toBe(start);
  });
});

describe("the city that moves", () => {
  it("walks, unless the device asks for less movement", async () => {
    const users = () => document.querySelector("svg")!.outerHTML;
    const open = () => openApp("/login", { account: null });
    await open();
    const still = users();
    await wait(200);
    expect(users()).toBe(still);
    const { matchMedia } = globalThis;
    globalThis.matchMedia = (() => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    })) as never;
    void open();
    await until(() => expect(page()).toContain("Welcome back"));
    const before = users();
    await until(() => expect(users()).not.toBe(before));
    globalThis.matchMedia = matchMedia;
  });
});
