import { type Item, type Scenario, isReference } from "./types";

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
    for (const item of scenario[type]) {
      const wrong = wrongShape(type, item);
      if (wrong) throw new Error(`${type} ${item.attributes.id}: ${wrong}`);
    }
  }
  return scenario;
}

const isPoint = (value: unknown) =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every((part) => typeof part === "number");
const isObject = (value: unknown) =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Fields the app reads, and what they must be when they are there. */
const SHAPES: [string, (value: unknown) => boolean, string][] = [
  ["attributes.coordinates", isPoint, "two numbers"],
  [
    "attributes.coordinates_trace",
    (value) => Array.isArray(value) && value.every(isPoint),
    "a list of places, each with two numbers",
  ],
  ["attributes.delay_slas", isObject, "an object"],
  ["attributes.making_requests", isObject, "an object"],
  ["relationships.access_patterns", isObject, "an object"],
  ...["applications", "services", "users", "nodes", "edge_servers"].map(
    (name): [string, (value: unknown) => boolean, string] => [
      `relationships.${name}`,
      (value) => Array.isArray(value) && value.every(isReference),
      "a list of items, each with class and id",
    ]
  ),
];

/** Says what is wrong with an item that would break the app, or null. */
export function wrongShape(type: string, item: Item): string | null {
  if (!isObject(item.relationships))
    return '"relationships" must be an object.';
  for (const [path, isRight, description] of SHAPES) {
    const [group, field] = path.split(".") as ["attributes", string];
    const value = item[group][field];
    const optional =
      value === undefined || (value === null && !NEEDED.has(type));
    if (!optional && !isRight(value)) {
      return `"${field}" must be ${description}.`;
    }
  }
  return null;
}

/** Things on the map, which can't have an empty place */
const NEEDED = new Set(["User", "EdgeServer", "BaseStation", "NetworkSwitch"]);

/** Quotes Infinity outside of text, leaving names that contain the word alone. */
export function quoteInfinity(text: string): string {
  return text.replace(/"(?:[^"\\]|\\.)*"|-?\bInfinity\b|\bNaN\b/g, (match) =>
    match.startsWith('"') ? match : match === "NaN" ? "null" : `"${match}"`
  );
}
