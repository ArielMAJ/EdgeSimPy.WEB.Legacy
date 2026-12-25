import i18n from "../src/i18n";
import { graphql } from "../src/lib/api";

const send = jest.fn(async () => ({ json: async () => ({ data: {} }) }));
beforeEach(() => {
  send.mockClear();
  globalThis.fetch = send as unknown as typeof fetch;
});
afterAll(() => i18n.changeLanguage("en"));

it.each(["en", "pt-BR", "es"])(
  "says that the app is in %s, with and without a login",
  async (language) => {
    await i18n.changeLanguage(language);
    await graphql("{ info }");
    await graphql("{ info }", {}, "a-token");
    const headers = send.mock.calls.map(
      (call) => (call as unknown as [string, RequestInit])[1].headers
    );
    expect(headers).toEqual([
      expect.objectContaining({ "Accept-Language": language }),
      expect.objectContaining({
        "Accept-Language": language,
        Authorization: "Bearer a-token",
      }),
    ]);
  }
);
