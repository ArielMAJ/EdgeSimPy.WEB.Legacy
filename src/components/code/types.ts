/** Something wrong in the code, from Ruff or from the rules of the simulator. */
export interface Problem {
  /** From 1, like the columns */
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  message: string;
  /** Errors stop it from running. The others are advice */
  severity: "error" | "warning";
  /** The name of the rule, such as F401 */
  rule?: string;
}

export interface Position {
  line: number;
  column: number;
}

export interface EditorProps {
  /** What it starts with. Change `key` to start again */
  initial: string;
  label: string;
  readOnly?: boolean;
  problems?: Problem[];
  onChange?: (code: string) => void;
  onMove?: (position: Position) => void;
  onSave?: () => void;
  onRun?: () => void;
  onFormat?: () => void;
}

export interface EditorHandle {
  /** Replaces everything, as one step that can be undone */
  setCode: (code: string) => void;
  goTo: (line: number, column?: number) => void;
}

export interface DiffProps {
  before: string;
  after: string;
  layout: "inline" | "split";
}
