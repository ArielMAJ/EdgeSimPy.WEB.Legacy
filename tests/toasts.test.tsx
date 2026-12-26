import { timeToRead, toast } from "../src/lib/toasts";
import {
  all,
  ana,
  answer,
  names,
  openApp,
  page,
  press,
  refusal,
  settle,
  type,
  useApp,
} from "./helpers/app";

const shown = () => names("[role=alert], [role=status]");

describe("messages that go away by themselves", () => {
  useApp();
  const show = async (...texts: string[]) => {
    texts.forEach((text) => toast.show(text));
    await settle();
  };

  it("stay longer when there is more to read, up to a point", () => {
    expect(timeToRead("No.")).toBe(5000);
    expect(timeToRead("a".repeat(80))).toBe(7800);
    expect(timeToRead("a".repeat(900))).toBe(10_000);
  });

  it("don't repeat what is already there, or cover the page", async () => {
    await openApp("/guide");
    await show("One.", "One.");
    expect(shown()).toEqual(["One."]);
    await show("Two.", "Three.", "Four.");
    expect(shown()).toEqual(["Two.", "Three.", "Four."]);
  });

  it("can be closed one by one", async () => {
    await openApp("/guide");
    await show("One.", "Two.");
    all("[aria-label=Dismiss]")[0].click();
    await settle();
    expect(shown()).toEqual(["Two."]);
  });

  it("tell what didn't work, and leave when it is tried again", async () => {
    let tries = 0;
    answer({
      login: () =>
        tries++ ? new Promise(() => {}) : refusal("X", "There was a problem."),
    });
    await openApp("/login", { account: null });
    await type("Email", ana.email);
    await type("Password", "secret");
    const logIn = () => press("Log in");
    await logIn();
    expect(shown()).toEqual(["There was a problem."]);
    await logIn();
    expect(shown()).toEqual([]);
  });

  it("say only once why the login ended", async () => {
    await openApp("/guide");
    answer({ scenarios: refusal("UNAUTHENTICATED") });
    await press("Scenarios");
    expect(shown()).toEqual(["Your session expired. Please log in again."]);
    await press("Dismiss");
    await press("Forgot your password?");
    await press("Back to login");
    expect(page()).not.toContain("expired");
  });
});
