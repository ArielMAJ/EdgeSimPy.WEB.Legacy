import {
  WIDTHS,
  address,
  all,
  ana,
  answer,
  asked,
  askedAs,
  field,
  isDisabled,
  names,
  openApp,
  page,
  press,
  refusal,
  settle,
  tokenOf,
  type,
  useApp,
} from "./helpers/app";

const SESSION = "edgesimpy.session";
const outside = { account: null };
const logIn = async () => {
  await type("Email", " ana@example.com ");
  await type("Password", "secret");
  await press("Log in");
};

describe("logging in", () => {
  useApp();
  beforeEach(() => answer({ login: { accessToken: tokenOf(7) } }));

  it("logs in, and goes back to the page that was asked for", async () => {
    await openApp("/scenarios?x=1", outside);
    expect(address()).toBe("/login");
    expect(isDisabled("Log in")).toBe(true);
    await logIn();
    expect(asked("login")).toEqual([
      { input: { email: "ana@example.com", password: "secret" } },
    ]);
    expect(address()).toBe("/scenarios?x=1");
    expect(localStorage.getItem(SESSION)).toBe(tokenOf(7));
    expect(new Set(askedAs("currentUser"))).toEqual(new Set([tokenOf(7)]));
  });

  it("doesn't take someone to a page of who was here before", async () => {
    answer({ currentUser: refusal("UNAUTHENTICATED") });
    await openApp("/account", { account: 9 });
    expect(address()).toBe("/login");
    answer({ currentUser: ana });
    await logIn();
    expect(address()).toBe("/");
  });

  it("says why it didn't work, and lets try again", async () => {
    answer({ login: refusal("UNAUTHENTICATED", "Invalid email or password.") });
    await openApp("/login", outside);
    await logIn();
    expect(page()).toContain("Invalid email or password.");
    expect(localStorage.getItem(SESSION)).toBeNull();
    expect(isDisabled("Log in")).toBe(false);
  });

  it("says when the server can't be reached", async () => {
    await openApp("/login", outside);
    globalThis.fetch = async () => {
      throw new TypeError("Failed to fetch");
    };
    await logIn();
    expect(page()).toContain("The server can't be reached.");
  });

  it("shows what is typed only when asked", async () => {
    await openApp("/login", outside);
    expect(field("Password").type).toBe("password");
    await press("Show what I typed");
    expect(field("Password").type).toBe("text");
    await press("Hide what I typed");
    expect(field("Password").type).toBe("password");
  });

  it("tells about the app, also on a phone", async () => {
    await openApp("/login", { account: null, width: WIDTHS.phone });
    await press("About this app");
    expect(page()).toContain("About EdgeSimPy.Web");
    expect(page()).toContain("Tauane Sales");
    await press("Close");
    expect(page()).not.toContain("Tauane Sales");
  });
});

describe("when the login ends", () => {
  useApp();

  it.each([
    ["REPLACED", "You logged in somewhere else"],
    [undefined, "Your session expired. Log in again."],
  ])("says why (%s)", async (reason, text) => {
    await openApp("/guide");
    answer({ scenarios: refusal("UNAUTHENTICATED", "x", reason) });
    await press("Scenarios");
    expect(address()).toBe("/login");
    expect(page()).toContain(text);
    expect(localStorage.getItem(SESSION)).toBeNull();
    expect(sessionStorage.getItem("edgesimpy.return")).toContain("/scenarios");
  });

  it("goes on with a login made in another tab", async () => {
    await openApp("/guide");
    localStorage.setItem(SESSION, `${tokenOf(7)}2`);
    let tries = 0;
    answer({
      scenarios: () => (tries++ ? [] : refusal("UNAUTHENTICATED")),
    });
    await press("Scenarios");
    expect(address()).toBe("/scenarios");
    expect(askedAs("scenarios").at(-1)).toBe(`${tokenOf(7)}2`);
  });

  it("logs out without waiting for the server", async () => {
    answer({ logOut: refusal("SSO_UNAVAILABLE") });
    await openApp("/account");
    await press("Log out");
    expect(address()).toBe("/login");
    expect(askedAs("logOut")).toEqual([tokenOf(7)]);
    expect(localStorage.getItem(SESSION)).toBeNull();
    expect(page()).not.toContain("expired");
  });
});

describe("creating an account", () => {
  useApp();
  const open = async () => {
    await openApp("/login", outside);
    all("[role=switch]")[0].click();
    await settle();
  };
  const fill = async () => {
    await type("Name and surname", " Bia Lima ");
    await type("Email", "bia@example.com");
    await type("Password", "Right-pass1");
  };

  it("creates it and logs in", async () => {
    answer({
      register: { email: "bia@example.com" },
      login: { accessToken: tokenOf(8) },
    });
    await open();
    expect(page()).toContain("Create your account");
    await fill();
    await press("Create account");
    expect(asked("register")).toEqual([
      {
        input: {
          fullName: "Bia Lima",
          email: "bia@example.com",
          password: "Right-pass1",
        },
      },
    ]);
    expect(address()).toBe("/");
  });

  it("checks what is written while it is written", async () => {
    await open();
    await fill();
    expect(isDisabled("Create account")).toBe(false);
    await type("Name and surname", "Bia");
    expect(page()).toContain("Add your surname too");
    expect(isDisabled("Create account")).toBe(true);
    await fill();
    const done = () =>
      all("[role=checkbox]")
        .filter(({ ariaChecked }) => ariaChecked === "true")
        .map(({ ariaLabel }) => ariaLabel);
    expect(done()).toHaveLength(4);
    await type("Password", "short1");
    expect(done()).toEqual(["A letter", "A number"]);
    expect(isDisabled("Create account")).toBe(true);
  });

  it("goes on to the login when it was created but couldn't log in", async () => {
    answer({
      register: { email: "bia@example.com" },
      login: refusal("SSO_UNAVAILABLE", "Try again soon."),
    });
    await open();
    await fill();
    await press("Create account");
    // Creating it again would only say that there is one with this email
    expect(page()).toContain("Welcome back");
    expect(page()).toContain("Your account was created");
    answer({ login: { accessToken: tokenOf(8) } });
    await press("Log in");
    expect(asked("register")).toHaveLength(1);
    expect(address()).toBe("/");
  });

  it("says when there is no room, and who to ask", async () => {
    answer({ acceptsAccounts: false });
    await open();
    expect(page()).toContain("All the accounts are taken.");
    expect(page()).toContain("Get an account");
    expect(page()).toContain("Ada");
  });

  it("isn't offered while nobody can", async () => {
    answer({ loginOptions: { password: true, registration: "nobody" } });
    await openApp("/login", outside);
    expect(page()).not.toContain("Create account");
    expect(page()).toContain("isn't taking new accounts now");
    answer({ login: { accessToken: tokenOf(7) } });
    await logIn();
    expect(address()).toBe("/");
  });

  it.each([
    ["list", "New accounts are only for invited emails."],
    ["full", "All the accounts are taken."],
  ])("says before who can (%s)", async (registration, text) => {
    answer({ loginOptions: { password: true, registration } });
    await openApp("/login", outside);
    expect(page()).not.toContain(text);
    all("[role=switch]")[0].click();
    await settle();
    expect(page()).toContain(text);
  });

  it("says why it was refused, and who to ask", async () => {
    answer({
      register: refusal(
        "NOT_INVITED",
        "New accounts are only for invited emails. Talk to Ada."
      ),
    });
    await open();
    await fill();
    await press("Create account");
    expect(page()).toContain("New accounts are only for invited emails.");
    expect(page()).toContain("Get an account");
  });
});

describe("the links that come by email", () => {
  useApp();

  it("asks for a new password", async () => {
    answer({ requestPasswordReset: true });
    await openApp("/login", outside);
    await press("Forgot your password?");
    expect(address()).toBe("/forgot-password");
    await type("Email", "ana@example.com");
    await press("Send link");
    expect(asked("requestPasswordReset")).toEqual([
      { email: "ana@example.com" },
    ]);
    expect(page()).toContain("If ana@example.com has an account");
    await press("Back to log in");
    expect(address()).toBe("/login");
  });

  it("isn't offered where there are no emails", async () => {
    answer({ activeFeatures: [] });
    await openApp("/login", outside);
    expect(names("[role=button]")).not.toContain("Forgot your password?");
    for (const link of ["forgot-password", "reset-password", "confirm-email"]) {
      await openApp(`/${link}`, outside);
      expect(address()).toBe("/login");
    }
  });

  it("changes the password with the link, whose token leaves the address", async () => {
    answer({ resetPassword: true });
    await openApp("/reset-password#token=abc");
    expect(address()).toBe("/reset-password");
    await type("New password", "weak");
    expect(isDisabled("Change password")).toBe(true);
    await type("New password", "Right-pass1");
    await press("Change password");
    expect(asked("resetPassword")).toEqual([
      { token: "abc", password: "Right-pass1" },
    ]);
    expect(page()).toContain("Your password was changed");
    expect(localStorage.getItem(SESSION)).toBeNull();
    await press("Log in");
    expect(address()).toBe("/login");
  });

  it("offers another link when this one is too old", async () => {
    answer({ resetPassword: refusal("INVALID_LINK", "Too old.") });
    await openApp("/reset-password#token=old", outside);
    await type("New password", "Right-pass1");
    await press("Change password");
    expect(page()).toContain("Too old.");
    await press("Ask for another link");
    expect(address()).toBe("/forgot-password");
  });

  it("confirms the email, once", async () => {
    answer({ confirmEmail: true });
    await openApp("/confirm-email#token=new", outside);
    expect(asked("confirmEmail")).toEqual([{ token: "new" }]);
    expect(page()).toContain("Your email is confirmed.");
    await press("Log in");
    expect(address()).toBe("/login");
  });

  it("says when it couldn't be confirmed", async () => {
    answer({ confirmEmail: refusal("INVALID_LINK", "Too old.") });
    await openApp("/confirm-email#token=older");
    expect(page()).toContain("Too old.");
    await press("Open the app");
    expect(address()).toBe("/");
  });

  it("reminds who didn't confirm it, and sends another", async () => {
    answer({
      currentUser: { ...ana, isEmailConfirmed: false },
      sendEmailConfirmation: true,
    });
    await openApp("/guide");
    expect(page()).toContain("Confirm your email to run simulations.");
    await press("Send again");
    expect(page()).toContain("Sent. Look for it in ana@example.com");
    expect(names("[role=button]")).not.toContain("Send again");
  });
});
