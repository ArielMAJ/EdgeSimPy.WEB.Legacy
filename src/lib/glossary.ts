import i18n from "@/i18n";
import type words from "@/i18n/locales/en/glossary.json";

export interface Term {
  title: string;
  text: string;
}

/** What each thing in the app is, in the words of someone who never used it. */
export type TermName = keyof typeof words.terms;

export const isTerm = (name: string): name is TermName =>
  i18n.exists(`glossary:terms.${name}`);

export const explain = (name: TermName): Term => ({
  title: i18n.t(`glossary:terms.${name}.title`),
  text: i18n.t(`glossary:terms.${name}.text`),
});

/** Fields of an EdgeSimPy file, by their name in it. The ones that aren't here have none. */
export const explainField = (name: string): Term | undefined =>
  i18n.exists(`glossary:fields.${name}`)
    ? {
        title: i18n.t(`glossary:fields.${name as "cpu"}.title`),
        text: i18n.t(`glossary:fields.${name as "cpu"}.text`),
      }
    : undefined;

/** The order of the guide */
export const GUIDE: {
  id: "city" | "simulation" | "results" | "account";
  terms: TermName[];
}[] = [
  {
    id: "city",
    terms: ["scenario", "place", "server", "cloud", "user", "service"],
  },
  {
    id: "simulation",
    terms: [
      "simulation",
      "algorithm",
      "ignis",
      "thea",
      "argos",
      "faticanti",
      "steps",
      "seed",
    ],
  },
  {
    id: "results",
    terms: [
      "request",
      "onTime",
      "late",
      "waiting",
      "delay",
      "placed",
      "moves",
      "power",
      "cpuUse",
      "timeline",
      "notes",
      "metrics",
    ],
  },
  {
    id: "account",
    terms: [
      "credits",
      "savedScenarios",
      "savedAlgorithms",
      "savedSimulations",
      "atOnce",
    ],
  },
];
