import {
  type Completion,
  type CompletionContext,
  type CompletionResult,
  snippetCompletion,
} from "@codemirror/autocomplete";
import { hoverTooltip } from "@codemirror/view";
import library from "./edgesimpy.json";

/** What EdgeSimPy has, taken from its own code and explanations. */
interface Member {
  type?: string;
  signature?: string;
  text?: string;
  onClass?: boolean;
}
interface ClassInfo {
  text: string;
  attributes: Record<string, Member>;
  methods: Record<string, Member>;
}
const CLASSES = library as unknown as Record<string, ClassInfo>;

/** Some explanations were cut in the middle. Ends them in the last whole sentence. */
function whole(text: string): string {
  if (/[.!?:)]\s*$/.test(text)) return text;
  const end = Math.max(text.lastIndexOf(". "), text.lastIndexOf(".\n"));
  return end > 40
    ? text.slice(0, end + 1)
    : text.length > 200
      ? `${text.replace(/\s+\S*$/, "")}…`
      : text;
}

const lower = (name: string) => name.toLowerCase().replaceAll("_", "");

/** Guesses from the name, as people call things what they are: edge_server, services... */
function classOf(name: string): ClassInfo | undefined {
  if (CLASSES[name]) return CLASSES[name];
  const text = lower(name).replace(/s$/, "");
  const known: Record<string, string> = {
    server: "EdgeServer",
    host: "EdgeServer",
    app: "Application",
    switch: "NetworkSwitch",
    link: "NetworkLink",
    station: "BaseStation",
    model: "Simulator",
    simulator: "Simulator",
  };
  const found =
    Object.keys(CLASSES).find((key) => text === key.toLowerCase()) ??
    Object.entries(known).find(([ending]) => text.endsWith(ending))?.[1] ??
    Object.keys(CLASSES).find((key) => text.endsWith(key.toLowerCase()));
  return found ? CLASSES[found] : undefined;
}

const explained = (text?: string) => (text ? { info: text } : {});

function membersOf(info: ClassInfo, onlyOnClass: boolean): Completion[] {
  const attributes = Object.entries(info.attributes).map(([label, member]) => ({
    label,
    type: "property",
    detail: member.type,
    ...explained(member.text),
  }));
  const methods = Object.entries(info.methods).map(([label, member]) => ({
    label,
    type: "method",
    detail: member.signature,
    apply: member.signature === "()" ? `${label}()` : `${label}(`,
    ...explained(member.text),
    boost: member.onClass === onlyOnClass ? 1 : 0,
  }));
  return onlyOnClass ? methods : [...attributes, ...methods];
}

/** For a name that says nothing, what any of the main classes has. */
const ANY = ["Service", "EdgeServer", "User", "Application"].reduce<
  Map<string, Completion>
>((all, name) => {
  for (const member of membersOf(CLASSES[name], false)) {
    if (!all.has(member.label)) {
      all.set(member.label, { ...member, detail: name });
    }
  }
  return all;
}, new Map());

const SNIPPETS = [
  snippetCompletion(
    "for ${service} in esp.Service.all():\n    if ${service}.server or ${service}.being_provisioned:\n        continue\n    ${pass}",
    { label: "for each service", type: "keyword", detail: "without a server" }
  ),
  snippetCompletion(
    "for ${server} in esp.EdgeServer.all():\n    if ${server}.has_capacity_to_host(${service}):\n        ${service}.provision(${server})\n        break",
    { label: "place in the first server", type: "keyword" }
  ),
  snippetCompletion('logger.info(f"${message}")', {
    label: "logger.info",
    type: "function",
    detail: "shown in the simulation",
  }),
];

export function completeEdgeSimPy(
  context: CompletionContext
): CompletionResult | null {
  const access = context.matchBefore(/[\w.()[\]]+\.\w*$/);
  if (access) {
    const parts = access.text.split(".");
    const typed = parts.pop()!;
    const from = context.pos - typed.length;
    const owner = parts.at(-1)!;
    const validFor = /^\w*$/;
    if (["esp", "edge_sim_py"].includes(owner)) {
      const options = Object.entries(CLASSES).map(([label, { text }]) => ({
        label,
        type: "class",
        ...explained(text),
      }));
      return { from, options, validFor };
    }
    const name = /(\w+)(\(.*\)|\[.*\])*$/.exec(owner)?.[1] ?? "";
    if (["np", "nx", "math", "random", "logger"].includes(name)) return null;
    const info = classOf(name);
    return {
      from,
      options: info ? membersOf(info, name in CLASSES) : [...ANY.values()],
      validFor,
    };
  }
  const word = context.matchBefore(/\w+$/);
  if (!word && !context.explicit) return null;
  return {
    from: word?.from ?? context.pos,
    options: SNIPPETS,
    validFor: /^\w*$/,
  };
}

/** The explanation of a name, below the mouse. */
export const explainOnHover = hoverTooltip(
  (view, position) => {
    const line = view.state.doc.lineAt(position);
    const column = position - line.from;
    const start = /\w*$/.exec(line.text.slice(0, column))!.index;
    const word = /^\w+/.exec(line.text.slice(start))?.[0];
    if (!word) return null;

    const owner = /(\w+)(\([^()]*\))?\.$/.exec(line.text.slice(0, start))?.[1];
    const info = owner && !CLASSES[word] ? classOf(owner) : undefined;
    const member: Member | undefined = CLASSES[word]
      ? { text: CLASSES[word].text }
      : (info?.methods[word] ??
        info?.attributes[word] ??
        (owner
          ? Object.values(CLASSES)
              .map(
                ({ methods, attributes }) => methods[word] ?? attributes[word]
              )
              .find((found) => found?.text)
          : undefined));
    if (!member || (!member.text && !member.type && !member.signature)) {
      return null;
    }
    return {
      pos: line.from + start,
      end: line.from + start + word.length,
      above: true,
      create: () => {
        const dom = document.createElement("div");
        dom.className = "cm-explanation";
        const title = document.createElement("code");
        title.textContent = member.signature
          ? `${word}${member.signature}`
          : member.type
            ? `${word}: ${member.type}`
            : word;
        dom.append(title);
        if (member.text) {
          const text = document.createElement("p");
          text.textContent = whole(member.text);
          dom.append(text);
        }
        return { dom };
      },
    };
  },
  { hoverTime: 120 }
);
