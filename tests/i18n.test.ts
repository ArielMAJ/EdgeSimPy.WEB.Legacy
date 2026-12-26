import i18n, { resources } from "../src/i18n";
import { detectLanguage } from "../src/i18n/detect";
import { translateServer } from "../src/i18n/server-messages";

type Texts = { [key: string]: string | Texts };
const flat = (texts: Texts, path = ""): [string, string][] =>
  Object.entries(texts).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[`${path}${key}`, value] as [string, string]]
      : flat(value, `${path}${key}.`)
  );
/** Portuguese has one more form, for zero */
const isExtra = (key: string) => key.endsWith("_zero");
const holes = (text: string) => [...text.matchAll(/\{\{\w+\}\}/g)].map(String);

const english = new Map(flat(resources.en));
const others = Object.keys(resources).filter((language) => language !== "en");

describe.each(others)("%s", (language) => {
  const texts = new Map(flat(resources[language as "es"]));

  it("has every text, and nothing else", () => {
    const keys = [...texts.keys()].filter((key) => !isExtra(key));
    expect(keys.sort()).toEqual([...english.keys()].sort());
  });

  it("fills the same holes", () => {
    for (const [key, text] of texts) {
      if (isExtra(key)) continue;
      expect([key, ...holes(text).sort()]).toEqual([
        key,
        ...holes(english.get(key)!).sort(),
      ]);
    }
  });
});

describe("The language at the beginning", () => {
  const all = Object.keys(resources) as (keyof typeof resources)[];
  const of = (...tags: string[]) =>
    tags.map((tag) => {
      const [languageCode, regionCode = null] = tag.split("-");
      return { languageCode, regionCode };
    });

  it.each([
    [of("pt-BR", "en-US"), null, "pt-BR"],
    [of("pt-PT"), null, "pt-BR"],
    [of("es-MX"), "America/Sao_Paulo", "es"],
    // Someone in Brazil who prefers English
    [of("en-US"), "America/Bahia", "en"],
    [of("fr-FR", "es-ES"), null, "es"],
    [of("de-BR"), null, "pt-BR"],
    [of("de"), "America/Bahia", "pt-BR"],
    [of("de"), "America/Argentina/Cordoba", "es"],
    [of("ja-JP"), "Asia/Tokyo", "en"],
    [of(), null, "en"],
  ])("%j in %s is %s", (locales, timeZone, language) => {
    expect(detectLanguage(all, locales, timeZone)).toBe(language);
  });
});

describe("Messages of the servers", () => {
  afterAll(() => i18n.changeLanguage("en"));

  it("are translated with their numbers", async () => {
    await i18n.changeLanguage("pt-BR");
    expect(
      translateServer(
        "You can save up to 5 scenarios. Delete one to make room."
      )
    ).toBe(
      "O limite de 5 cenários salvos foi atingido. Exclua um para continuar."
    );
    expect(
      translateServer(
        "There is a problem with our notifications. Try again later, or write to Ariel at a@b.co."
      )
    ).toContain("contate Ariel em a@b.co.");
    await i18n.changeLanguage("es");
    expect(translateServer("Too many tries. Wait 1 minutes.")).toBe(
      "Demasiados intentos. Intente de nuevo en 1 minuto."
    );
  });

  it("stay as they are when they are new", () => {
    expect(translateServer("Something new.")).toBe("Something new.");
  });
});
