import { ExpoRoot } from "expo-router/build/ExpoRoot";
import { createElement } from "react";
import i18n from "../../src/i18n";
import { languagePreference } from "../../src/i18n/language";
import { mutations, queries } from "../../src/lib/api";
import { themePreference } from "../../src/lib/theme";
import { toast } from "../../src/lib/toasts";
import { createRoot, loadPages, pages } from "./pages";

/**
 * Opens the whole app, with its real pages and addresses, and uses it like a person: by what
 * is written on the screen. Only the BFF and the storage of files are replaced, by answers
 * written in each test.
 */

type Name = keyof typeof queries | keyof typeof mutations;
type Variables = Record<string, any>;
type Answer = unknown | ((variables: Variables) => unknown);

const operations = Object.entries({ ...queries, ...mutations }) as [
  Name,
  string,
][];
/** Under which name the answer of each one comes */
const fieldOf = (query: string) =>
  /^[^{]*\{\s*(\w+)/.exec(query.replace(/^(query|mutation) \([^)]*\)/, ""))![1];

/** An error that the BFF answers with */
export const refusal = (code: string, message = "Refused.", reason?: string) =>
  Object.assign(new Error(message), { code, reason });

let answers: Partial<Record<Name, Answer>> = {};
let stored: Record<string, string | undefined> = {};
let sent: { name: string; variables: Variables; token: string | null }[] = [];
let unexpected: string[] = [];

/** How the BFF answers from now on, by the names in src/lib/api.ts */
export const answer = (more: Partial<Record<Name, Answer>>) =>
  void Object.assign(answers, more);

/** With what each time that an operation was asked for */
export const asked = (name: Name) =>
  sent.filter((one) => one.name === name).map(({ variables }) => variables);
export const askedAs = (name: Name) =>
  sent.filter((one) => one.name === name).map(({ token }) => token);

/** The files behind the links, such as https://files.test/city.json */
export const file = (name: string, text?: string) => (stored[name] = text);
export const storedFile = (name: string) => stored[name];

/** Only what the app uses of one */
const respond = (body: unknown, status = 200) => {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return {
    ok: status < 300,
    status,
    json: async () => JSON.parse(text),
    text: async () => text,
  };
};

const answerQuery = async (init: RequestInit) => {
  const { query, variables } = JSON.parse(init.body as string);
  const [name] = operations.find(([, text]) => text === query)!;
  const login = (init.headers as Record<string, string>).Authorization;
  sent.push({ name, variables, token: login?.slice(7) ?? null });
  if (!(name in answers)) {
    unexpected.push(name);
    return respond({ errors: [{ message: "?", code: "INTERNAL" }] });
  }
  const known = answers[name];
  const value = await (typeof known === "function" ? known(variables) : known);
  if (value instanceof Error) {
    const { message, code, reason } = value as ReturnType<typeof refusal>;
    return respond({ errors: [{ message, code, reason }] });
  }
  const data = name === "admin" ? value : { [fieldOf(query)]: value };
  return respond({ data });
};

const answerFile = (name: string, init?: RequestInit) => {
  if (init?.method === "PUT") {
    stored[name] = init.body as string;
    return respond("");
  }
  const text = stored[name];
  return text === undefined ? respond("", 404) : respond(text);
};

/** Any token that carries the number of an account */
export const tokenOf = (account: number) =>
  `h.${btoa(JSON.stringify({ uid: account }))}.s`;

export const ana = {
  name: "Ana Souza",
  email: "ana@example.com",
  isAdmin: false,
  isEmailConfirmed: true,
};
const everything = { used: 1, limit: 10 };

/** What every page needs, for an account without anything */
const nothing = (): typeof answers => ({
  activeFeatures: ["emails"],
  currentUser: ana,
  closedTips: [],
  closeTip: true,
  scenarios: [],
  runs: [],
  savedAlgorithms: [],
  algorithms: [],
  publicationRequests: [],
  creditHistory: [],
  acceptsAccounts: true,
  loginOptions: { password: true, arta: null },
  systemOwner: { name: "Ada", email: "ada@example.com", donationUrl: null },
  usage: {
    credits: 5,
    scenarios: everything,
    algorithms: everything,
    savedRuns: everything,
    runsAtOnce: everything,
  },
  logOut: true,
});

let root: ReturnType<typeof createRoot> | undefined;

/** How wide the window is */
export const WIDTHS = { computer: 1200, phone: 390 };

const resizeTo = (width: number) => {
  Object.assign(window, { innerWidth: width, innerHeight: 800 });
  Object.defineProperty(document.documentElement, "clientWidth", {
    configurable: true,
    value: width,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    configurable: true,
    value: 800,
  });
  window.dispatchEvent(new Event("resize"));
};

/** As in a new tab. With somebody logged in, unless `account` is null */
export const openApp = async (
  address = "/",
  {
    account = 7,
    width = WIDTHS.computer,
  }: { account?: number | null; width?: number } = {}
) => {
  root?.unmount();
  toast.clear();
  if (account !== null)
    localStorage.setItem("edgesimpy.session", tokenOf(account));
  resizeTo(width);
  history.replaceState(null, "", address);
  const place = document.createElement("div");
  document.body.replaceChildren(place);
  root = createRoot(place);
  root.render(
    createElement(ExpoRoot, {
      context: pages,
      location: new URL(window.location.href),
    })
  );
  await settle();
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** What opens over the page waits for the end of its movement to come and to leave */
const endFades = () => {
  for (const over of document.querySelectorAll("body > div > div"))
    over.dispatchEvent(new Event("animationend", { bubbles: true }));
};

/** Lets the page finish what it is doing: until nothing changes for a while */
export const settle = async () => {
  let before = "";
  for (let still = 0; still < 4;) {
    await wait(10);
    // In a busy computer the time passes without React having had its turns, and it
    // leaves for later what is less urgent, such as a search
    for (let turn = 0; turn < 5; turn++) await wait(0);
    endFades();
    const now = document.body.innerHTML + sent.length;
    still = now === before ? still + 1 : 0;
    before = now;
  }
};

/** For what takes some time */
export const until = async (check: () => void, most = 4000) => {
  for (const end = Date.now() + most; ; await wait(20)) {
    try {
      return check();
    } catch (problem) {
      if (Date.now() > end) throw problem;
    }
  }
};

/** Without the icons, which are letters of a font of their own */
const clean = (text: string | null) =>
  (text ?? "")
    .replace(/[\uE000-\uF8FF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const nameOf = (element: Element) =>
  clean(element.getAttribute("aria-label") ?? element.textContent);
const isThere = (element: Element) =>
  !element.closest("[aria-hidden=true], [inert]");

export const all = <T extends HTMLElement = HTMLElement>(selector: string) =>
  [...document.body.querySelectorAll<T>(selector)].filter(isThere);
export const names = (selector: string) => all(selector).map(nameOf);

const PRESSABLE =
  "button, a, [role=button], [role=tab], [role=radio], [role=link], [role=switch], [role=checkbox], [role=menuitem], [tabindex='0']:not(input):not(textarea)";

export const find = <T extends HTMLElement = HTMLElement>(
  name: string | RegExp,
  selector = PRESSABLE
) => {
  const isIt = (element: Element) =>
    typeof name === "string"
      ? nameOf(element) === name
      : name.test(nameOf(element));
  const found = all<T>(selector).filter(isIt).at(-1);
  if (found) return found;
  throw new Error(`No "${name}". There are: ${names(selector).join(" | ")}`);
};
export const isDisabled = (name: string | RegExp) => {
  const { ariaDisabled } = find(name);
  return ariaDisabled === "true" || find(name).hasAttribute("disabled");
};

/** A press in a place of something, for what depends on where it was */
export const pressAt = async (element: Element, x: number, y = 0) => {
  const at = {
    clientX: x,
    clientY: y,
    pageX: x,
    pageY: y,
    offsetX: x,
    offsetY: y,
  };
  for (const kind of ["mousedown", "mouseup", "click"]) {
    const event = new MouseEvent(kind, {
      bubbles: true,
      cancelable: true,
      buttons: kind === "mousedown" ? 1 : 0,
    });
    for (const [name, value] of Object.entries(at))
      Object.defineProperty(event, name, { value });
    element.dispatchEvent(event);
  }
  await settle();
};

/** With the mouse held, to one side or up and down, and let go in the end */
export const drag = async (
  element: Element,
  steps: { x?: number; y?: number; wait?: number }[],
  { letsGo = true } = {}
) => {
  const send = (kind: string, x: number, y: number) => {
    const event = new MouseEvent(kind, {
      bubbles: true,
      cancelable: true,
      buttons: kind === "mouseup" ? 0 : 1,
    });
    for (const [name, value] of Object.entries({
      clientX: x,
      clientY: y,
      pageX: x,
      pageY: y,
    }))
      Object.defineProperty(event, name, { value });
    element.dispatchEvent(event);
  };
  let last = { x: 0, y: 0 };
  send("mousedown", 0, 0);
  for (const { x = 0, y = 0, wait: ms = 20 } of steps) {
    // The first moves only begin it
    send("mousemove", (last.x + x) / 2, (last.y + y) / 2);
    await wait(10);
    send("mousemove", x, y);
    await wait(ms);
    last = { x, y };
  }
  if (letsGo) send("mouseup", last.x, last.y);
  await settle();
};

/** A key, as if this had the focus */
export const key = async (
  element: Element,
  name: string,
  more: KeyboardEventInit = {}
) => {
  const event = new KeyboardEvent("keydown", {
    key: name,
    bubbles: true,
    cancelable: true,
    ...more,
  });
  element.dispatchEvent(event);
  await settle();
  return event;
};

/** Chooses one from a list that opens */
export const choose = async (list: string, option: string | RegExp) => {
  await press(new RegExp(`^${list}: `));
  await press(option);
};

export const press = async (name: string | RegExp) => {
  find(name).click();
  await settle();
};

const FIELDS = "input, textarea";
export const field = (name: string | RegExp) =>
  find<HTMLInputElement>(name, FIELDS);

export const type = async (name: string | RegExp, text: string) => {
  const input = field(name);
  const { set } = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(input),
    "value"
  )!;
  set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
};

export const page = () => {
  const copy = document.body.cloneNode(true) as HTMLElement;
  copy
    .querySelectorAll("[aria-hidden=true], [inert], style")
    .forEach((hidden) => hidden.remove());
  return clean(copy.textContent);
};
export const address = () =>
  window.location.pathname + window.location.search + window.location.hash;

/** Of everything, as nothing is really drawn */
const SIZE = { offsetWidth: 400, offsetHeight: 40 };

const fillBrowser = () => {
  Object.assign(globalThis, {
    fetch: async (url: string | URL, init?: RequestInit) => {
      const { pathname, host } = new URL(url);
      if (pathname === "/graphql") return answerQuery(init!);
      if (host === "files.test") return answerFile(pathname.slice(1), init);
      throw new TypeError(`Failed to fetch ${url}`);
    },
    // Everything has a size, and says it as soon as it is there
    ResizeObserver: class {
      constructor(private readonly tell: (entries: object[]) => void) {}
      observe(target: Element) {
        const contentRect = {
          width: SIZE.offsetWidth,
          height: SIZE.offsetHeight,
        };
        setTimeout(() => this.tell([{ target, contentRect }]));
      }
      unobserve() {}
      disconnect() {}
    },
  });
  for (const [name, size] of Object.entries(SIZE)) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get: () => size,
    });
  }
};

/** To call once in each file */
export const useApp = () => {
  beforeAll(loadPages, 120_000);
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    themePreference.save("light");
    languagePreference.save("en");
    answers = nothing();
    stored = {};
    sent = [];
    unexpected = [];
    fillBrowser();
  });
  afterEach(async () => {
    root?.unmount();
    root = undefined;
    await wait(0);
    jest.restoreAllMocks();
    // Nothing was asked for without the test knowing
    expect(unexpected).toEqual([]);
  });
  afterAll(() => i18n.changeLanguage("en"));
};
