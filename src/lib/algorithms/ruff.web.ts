import { Asset } from "expo-asset";
import type { Problem } from "@/components/code/types";

/**
 * Ruff, the linter and formatter that most Python projects use, running in the browser.
 * The code doesn't leave the device to be checked. It is big, so it is only downloaded
 * by who opens the editor, and once.
 */
const CONFIG = `
line-length = 100
target-version = "py312"
[lint]
select = ["E", "F", "W", "B", "C4", "SIM", "UP", "PLE", "RUF"]
ignore = ["E501", "B006", "SIM108", "RUF001", "RUF002", "RUF003", "RUF012", "W292"]
`;
/** The ones that make the code stop when it reaches them */
const ERRORS = /^(E9|F6|F7|F82|PLE|invalid-syntax)/;

interface Diagnostic {
  code: string | null;
  message: string;
  start_location: { row: number; column: number };
  end_location: { row: number; column: number };
}

let loading: ReturnType<typeof load> | null = null;

async function load() {
  const {
    default: start,
    Workspace,
    PositionEncoding,
  } = await import("@astral-sh/ruff-wasm-web");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const file = require("@astral-sh/ruff-wasm-web/ruff_wasm_bg.wasm");
  await start({ module_or_path: fetch(Asset.fromModule(file).uri) });
  return Workspace.fromToml(CONFIG, PositionEncoding.Utf16);
}

const ruff = () =>
  (loading ??= load().catch((error) => {
    loading = null;
    throw error;
  }));

/** Empty when it can't be loaded, as the server still checks what matters. */
export async function lint(code: string): Promise<Problem[]> {
  const workspace = await ruff().catch(() => null);
  if (!workspace) return [];
  return (workspace.check(code) as Diagnostic[]).map((found) => ({
    line: found.start_location.row,
    column: found.start_location.column,
    endLine: found.end_location.row,
    endColumn: found.end_location.column,
    message: found.message,
    rule: found.code ?? undefined,
    severity: !found.code || ERRORS.test(found.code) ? "error" : "warning",
  }));
}

/** Fails when the code has a syntax error. */
export const format = async (code: string): Promise<string> =>
  (await ruff()).format(code);
