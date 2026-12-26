import { createHash } from "node:crypto";
import { forgetArtaReturn, takeArtaReturn } from "../src/lib/arta.web";
import { leaveForGood, leaveTo } from "../src/lib/leave";
import {
  address,
  ana,
  answer,
  asked,
  askedAs,
  isDisabled,
  names,
  openApp as openPage,
  page,
  press,
  refusal,
  settle,
  tokenOf,
  type,
  useApp,
} from "./helpers/app";

jest.mock("../src/lib/leave", () => ({
  leaveTo: jest.fn(),
  leaveForGood: jest.fn(),
}));

/** A new page, as each time that ARTA comes back */
const openApp: typeof openPage = (...where) => {
  forgetArtaReturn();
  return openPage(...where);
};

const SESSION = "edgesimpy.session";
const outside = { account: null };
const HERE = "http://localhost/login/arta";
const arta = {
  authorizeUrl: "https://arta.test/oauth/authorize",
  clientId: "us",
};
const inside = {
  login: { accessToken: tokenOf(7) },
  ticket: null,
  email: null,
};
const missing = { login: null, ticket: "the-ticket", email: ana.email };

/** Where the person was sent to */
const sentTo = () => {
  const [last] = jest.mocked(leaveTo).mock.lastCall!;
  const { origin, pathname, searchParams } = new URL(last);
  return {
    page: origin + pathname,
    ...Object.fromEntries(searchParams),
  } as Record<string, string>;
};
/** Begins in the app, and gives the address that ARTA comes back to */
const begin = async (
  from = "/login",
  options: { account?: null } = outside,
  who = "ARTA"
) => {
  await openApp(from, options);
  await press(
    options.account === null ? `Continue with ${who}` : `Connect ${who} account`
  );
  return `/login/arta?code=the-code&state=${sentTo().state}`;
};

describe("logging in with ARTA", () => {
  useApp();
  beforeEach(() => {
    sessionStorage.clear();
    jest.mocked(leaveTo).mockClear();
    jest.mocked(leaveForGood).mockClear();
    answer({ loginOptions: { password: true, arta }, openWithArta: inside });
  });

  it("is only there when it is on", async () => {
    answer({ loginOptions: { password: true, arta: null } });
    await openApp("/login", outside);
    expect(names("button")).not.toContain("Continue with ARTA");
    answer({ loginOptions: refusal("INTERNAL") });
    await openApp("/login", outside);
    expect(names("button")).toContain("Log in");
    expect(names("button")).not.toContain("Continue with ARTA");
  });

  it("can be the only one", async () => {
    answer({ loginOptions: { password: false, arta } });
    await openApp("/login", outside);
    expect(names("button")).toContain("Continue with ARTA");
    expect(names("button")).not.toContain("Log in");
    expect(names("button")).not.toContain("Forgot your password?");
  });

  it("does the same with Google and Apple", async () => {
    const google = {
      authorizeUrl: "https://arta.test/external/google",
      clientId: "us",
    };
    answer({ loginOptions: { password: true, arta: null, google } });
    const back = await begin("/scenarios", outside, "Google");
    expect(names("button")).not.toContain("Continue with ARTA");
    expect(names("button")).not.toContain("Continue with Apple");
    expect(sentTo()).toMatchObject({
      page: google.authorizeUrl,
      client_id: "us",
      redirect_uri: HERE,
      code_challenge_method: "S256",
    });
    answer({ openWithArta: missing });
    await openApp(back, outside);
    expect(page()).toContain("to connect it to your Google account");

    const again = await begin("/scenarios", outside, "Google");
    await openApp(
      again.replace("code=the-code", "error=access_denied"),
      outside
    );
    expect(page()).toContain("Login with Google was not completed");
    // What went wrong there isn't the same as giving up, and also says what to do
    const last = await begin("/scenarios", outside, "Google");
    await openApp(last.replace("code=the-code", "error=server_error"), outside);
    expect(page()).toContain("Login with Google is temporarily unavailable");
    expect(asked("openWithArta")).toHaveLength(1);
  });

  it("goes there and comes back to the page that was asked for", async () => {
    const back = await begin("/scenarios?x=1");
    const sent = sentTo();
    expect(sent).toMatchObject({
      page: arta.authorizeUrl,
      response_type: "code",
      client_id: "us",
      redirect_uri: HERE,
      code_challenge_method: "S256",
    });
    await openApp(back, outside);
    const [{ input }] = asked("openWithArta");
    expect(input).toMatchObject({ code: "the-code", redirectUri: HERE });
    // Only who began it can finish it
    expect(
      createHash("sha256").update(input.verifier).digest("base64url")
    ).toBe(sent.code_challenge);
    expect(askedAs("openWithArta")).toEqual([null]);
    expect(address()).toBe("/scenarios?x=1");
    expect(localStorage.getItem(SESSION)).toBe(tokenOf(7));
  });

  it("asks once for the password of the account that is already here", async () => {
    answer({
      openWithArta: missing,
      connectArta: refusal("UNAUTHENTICATED", "This password is wrong."),
    });
    await openApp(await begin(), outside);
    expect(page()).toContain("You already have an account");
    expect(page()).toContain(ana.email);
    expect(isDisabled("Connect accounts")).toBe(true);
    await type("EdgeSimPy.Web password", "no");
    await press("Connect accounts");
    expect(page()).toContain("Incorrect password.");
    expect(localStorage.getItem(SESSION)).toBe(null);

    answer({ connectArta: { accessToken: tokenOf(7) } });
    await type("EdgeSimPy.Web password", "secret");
    await press("Connect accounts");
    expect(asked("connectArta").at(-1)).toEqual({
      ticket: "the-ticket",
      password: "secret",
    });
    expect(address()).toBe("/");
  });

  it("doesn't take a login that didn't begin here", async () => {
    // Someone sends the address of their own login, for others to work in their account
    await openApp("/login/arta?code=theirs&state=theirs", outside);
    expect(page()).toContain("This login request is invalid or has expired");
    await begin();
    await openApp("/login/arta?code=theirs&state=other", outside);
    expect(page()).toContain("This login request is invalid or has expired");
    expect(asked("openWithArta")).toEqual([]);
    expect(address()).toBe("/login/arta");
    await press("Go back");
    expect(address()).toBe("/login");
  });

  it("begins by itself when the page is opened from the list of apps", async () => {
    await openApp("/login/arta", outside);
    expect(jest.mocked(leaveForGood).mock.lastCall![0]).toContain(
      `${arta.authorizeUrl}?response_type=code`
    );
    expect(asked("openWithArta")).toEqual([]);

    jest.mocked(leaveForGood).mockClear();
    await openApp("/login/arta");
    expect(address()).toBe("/");
    answer({ loginOptions: { password: true, arta: null } });
    localStorage.clear();
    await openApp("/login/arta", outside);
    expect(address()).toBe("/login");
    expect(leaveForGood).not.toHaveBeenCalled();
  });

  it("comes back in the phones that are some years old too", async () => {
    // The Safari of before 2023 doesn't have it
    const size = Object.getOwnPropertyDescriptor(
      URLSearchParams.prototype,
      "size"
    );
    Object.defineProperty(URLSearchParams.prototype, "size", {
      configurable: true,
      value: undefined,
    });
    try {
      await openApp(await begin(), outside);
      expect(address()).toBe("/");
      expect(leaveForGood).not.toHaveBeenCalled();
    } finally {
      if (size) Object.defineProperty(URLSearchParams.prototype, "size", size);
    }
  });

  it("gives the same answer when the page is made twice", async () => {
    for (const [what, expected] of [
      ["code=the-code", { gaveUp: false, isNew: false }],
      ["error=access_denied", { gaveUp: true, isNew: false, input: null }],
    ] as const) {
      const back = await begin();
      history.replaceState(null, "", back.replace("code=the-code", what));
      const first = takeArtaReturn();
      expect(first).toMatchObject(expected);
      expect(window.location.search).toBe("");
      expect(takeArtaReturn()).toEqual(first);
      // The router can also write the address again
      history.replaceState(null, "", back.replace("code=the-code", what));
      expect(takeArtaReturn()).toEqual(first);
    }
  });

  it("works once for each time", async () => {
    const back = await begin();
    await openApp(back, outside);
    localStorage.clear();
    await openApp(back, outside);
    expect(page()).toContain("This login request is invalid or has expired");
    expect(asked("openWithArta")).toHaveLength(1);
  });

  it("says why it didn't work", async () => {
    const back = await begin();
    await openApp(
      back.replace("code=the-code", "error=access_denied"),
      outside
    );
    expect(page()).toContain("Login with ARTA was not completed");
    expect(asked("openWithArta")).toEqual([]);

    answer({
      openWithArta: refusal(
        "BAD_USER_INPUT",
        "This login request has expired or was already used. Please try again."
      ),
    });
    await openApp(await begin(), outside);
    expect(page()).toContain("This login request has expired");
  });
});

describe("the ARTA account in the page of the account", () => {
  useApp();
  beforeEach(() => {
    sessionStorage.clear();
    answer({
      loginOptions: { password: true, arta },
      connectedLogins: { providers: [], hasPassword: true },
      openWithArta: inside,
    });
  });

  it("is only there when it is on", async () => {
    answer({ loginOptions: { password: true, arta: null } });
    await openApp("/account");
    expect(page()).not.toContain("ARTA account");
    expect(asked("connectedLogins")).toEqual([]);
  });

  it("is connected to who is logged in", async () => {
    const back = await begin("/account", {});
    answer({
      connectedLogins: { providers: ["arta"], hasPassword: true },
      openWithArta: missing,
      connectArta: { accessToken: tokenOf(7) },
    });
    await openApp(back);
    expect(askedAs("openWithArta")).toEqual([tokenOf(7)]);
    expect(page()).toContain("Confirm your identity");
    await type("EdgeSimPy.Web password", "secret");
    await press("Connect accounts");
    expect(address()).toBe("/account");
    expect(page()).toContain("Your ARTA account was connected.");
    expect(names("button")).toContain("Disconnect ARTA account");
  });

  it("shows each type of login that is on, with its own state", async () => {
    const google = { ...arta, authorizeUrl: "https://arta.test/google" };
    answer({
      loginOptions: { password: true, arta, google },
      connectedLogins: { providers: ["google"], hasPassword: true },
      disconnectLogin: true,
    });
    await openApp("/account");
    expect(names("button")).toContain("Connect ARTA account");
    expect(names("button")).not.toContain("Connect Apple account");
    await press("Disconnect Google account");
    expect(asked("disconnectLogin")).toEqual([{ provider: "google" }]);
  });

  it("isn't connected to someone else who logged in meanwhile", async () => {
    const back = await begin("/account", {});
    await openApp(back, { account: 9 });
    expect(page()).toContain("This login request is invalid or has expired");
    expect(asked("openWithArta")).toEqual([]);
  });

  it("is disconnected, unless it is the only way in", async () => {
    answer({
      connectedLogins: { providers: ["arta"], hasPassword: true },
      disconnectLogin: true,
    });
    await openApp("/account");
    answer({ connectedLogins: { providers: [], hasPassword: true } });
    await press("Disconnect ARTA account");
    await settle();
    expect(asked("disconnectLogin")).toEqual([{ provider: "arta" }]);
    expect(names("button")).toContain("Connect ARTA account");
    expect(page()).toContain("Email and password" + ana.email);

    answer({ connectedLogins: { providers: ["arta"], hasPassword: false } });
    await openApp("/account");
    expect(isDisabled("Disconnect ARTA account")).toBe(true);
    expect(page()).toContain("No password set");
    expect(page()).toContain("This is your only login method");
  });

  it("gets a password by email when it doesn't have one", async () => {
    answer({
      connectedLogins: { providers: ["arta"], hasPassword: false },
      requestPasswordReset: true,
    });
    await openApp("/account");
    // As who is logged in, because emails can be on for only some people
    expect(askedAs("activeFeatures")).toContain(tokenOf(7));
    await press("Add password");
    expect(asked("requestPasswordReset")).toEqual([{ email: ana.email }]);
    expect(page()).toContain(`We sent a link to ${ana.email} to set`);
    expect(names("button")).toContain("Resend");
  });

  it("doesn't offer a password that it can't send", async () => {
    answer({
      activeFeatures: [],
      connectedLogins: { providers: ["arta"], hasPassword: false },
    });
    await openApp("/account");
    expect(names("button")).not.toContain("Add password");
    expect(page()).toContain("and cannot be disconnected");
  });
});
