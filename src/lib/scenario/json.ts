import type { Scenario } from "./types";

/**
 * Python writes infinity as a bare word, which JSON doesn't have. It is kept as text
 * here, and the simulator turns it back into a number.
 */
export function parseScenario(text: string): Scenario {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    try {
      data = JSON.parse(quoteInfinity(text));
    } catch {
      throw new Error("This file is not valid JSON.");
    }
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("A scenario must be an object with lists of items.");
  }
  const scenario: Scenario = {};
  for (const [type, items] of Object.entries(data)) {
    if (type === "Simulator" || type === "Topology") continue;
    if (
      !Array.isArray(items) ||
      items.some((item) => typeof item?.attributes?.id !== "number")
    ) {
      throw new Error(
        `"${type}" is not a list of EdgeSimPy items with an id each.`
      );
    }
    scenario[type] = items.map((item) => ({
      ...item,
      relationships: item.relationships ?? {},
    }));
  }
  return scenario;
}

/** Quotes Infinity outside of text, leaving names that contain the word alone. */
export function quoteInfinity(text: string): string {
  return text.replace(/"(?:[^"\\]|\\.)*"|-?\bInfinity\b|\bNaN\b/g, (match) =>
    match.startsWith('"') ? match : match === "NaN" ? "null" : `"${match}"`
  );
}
