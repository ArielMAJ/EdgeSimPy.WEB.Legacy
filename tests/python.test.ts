import { CompletionContext } from "@codemirror/autocomplete";
import { python } from "@codemirror/lang-python";
import { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import {
  completeEdgeSimPy,
  explainOnHover,
} from "../src/components/code/python";

/** What is offered in the "|" of some code */
const offered = (text: string, explicit = false) => {
  const pos = text.indexOf("|");
  const state = EditorState.create({
    doc: text.replaceAll("|", ""),
    extensions: python(),
  });
  const found = completeEdgeSimPy(new CompletionContext(state, pos, explicit));
  return (
    found && {
      from: found.from,
      labels: found.options.map(({ label }) => label),
      options: found.options,
    }
  );
};

jest.mock("@codemirror/view", () => ({
  ...jest.requireActual("@codemirror/view"),
  hoverTooltip: (source: unknown) => ({ source }),
}));

describe("what is offered while the code is written", () => {
  it("is what the library has, after its name", () => {
    expect(offered("esp.|")!.labels).toEqual(
      expect.arrayContaining(["Service", "EdgeServer", "User"])
    );
  });

  it("is what a thing has, by how it is called", () => {
    for (const name of [
      "server",
      "edge_server",
      "best_server",
      "host",
      "EdgeServer",
      "servers[0]",
    ]) {
      expect(offered(`${name}.|`)!.labels).toContain("has_capacity_to_host");
    }
    expect(offered("service.|")!.labels).toContain("being_provisioned");
    expect(offered("app.|")!.labels).toContain("services");
    expect(offered("service.|")!.labels).not.toContain("has_capacity_to_host");
  });

  it("is only what can be done with a class, after the class", () => {
    const { labels, options } = offered("esp.Service.al|")!;
    expect(labels).toContain("all");
    expect(labels).not.toContain("cpu_demand");
    expect(options.find(({ label }) => label === "all")!.boost).toBe(1);
  });

  it("is a bit of everything when the name says nothing", () => {
    const { labels, options, from } = offered("x = thing.cp|")!;
    expect(labels).toEqual(
      expect.arrayContaining(["cpu_demand", "has_capacity_to_host"])
    );
    expect(
      options.find(({ label }) => label === "has_capacity_to_host")!.detail
    ).toBe("EdgeServer");
    expect(from).toBe("x = thing.".length);
  });

  it("leaves other libraries for others", () => {
    for (const name of ["np", "math", "random", "logger"])
      expect(offered(`${name}.|`)).toBeNull();
  });

  it("are pieces of code in a new word, but not in an empty place", () => {
    expect(offered("fo|")!.labels).toContain("for each service");
    expect(offered(" |")).toBeNull();
    expect(offered(" |", true)!.labels).toContain("for each service");
  });
});

type Explain = (
  view: EditorView,
  position: number
) => { pos: number; end: number; create: () => { dom: HTMLElement } } | null;

/** What is explained when the mouse stops over the "|" of some code */
const explained = (text: string) => {
  const { source } = explainOnHover as unknown as { source: Explain };
  const state = EditorState.create({ doc: text.replaceAll("|", "") });
  const found = source({ state } as EditorView, text.indexOf("|"));
  if (!found) return null;
  const { dom } = found.create();
  return {
    word: state.sliceDoc(found.pos, found.end),
    title: dom.querySelector("code")!.textContent,
    text: dom.querySelector("p")?.textContent,
  };
};

describe("what is explained below the mouse", () => {
  it("is what a class, or a part of something, is for", () => {
    expect(explained("\nesp.Serv|ice.all()")).toEqual({
      word: "Service",
      title: "Service",
      text: "Represents a service within the edge simulation framework.",
    });
    const { title, text } = explained("if service.being_prov|isioned:")!;
    expect(title).toBe("being_provisioned: bool");
    expect(text).toMatch(/^Indicates whether the service.*\.$/);
    expect(explained("server.has_cap|acity_to_host(x)")!.title).toMatch(
      /^has_capacity_to_host\(.*\)/
    );
  });

  it("is found also when the name before it says nothing", () => {
    expect(explained("thing.has_cap|acity_to_host(x)")!.word).toBe(
      "has_capacity_to_host"
    );
  });

  it("is nothing for what isn't of the library", () => {
    for (const text of ["x = 1 |", "to|tal = 1", "thing.unkno|wn"])
      expect(explained(text)).toBeNull();
  });
});
