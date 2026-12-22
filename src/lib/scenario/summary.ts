import type { ScenarioInfo } from "../api";
import { counted } from "../format";

export function summarize({
  counts,
  ready,
}: Pick<ScenarioInfo, "counts" | "ready">): string {
  if (!ready) return "Its file was never uploaded";
  const count = (type: string) =>
    counts.find((item) => item.type === type)?.count ?? 0;
  return [
    counted(count("EdgeServer"), "server"),
    counted(count("User"), "user"),
    counted(count("Service"), "service"),
  ].join(", ");
}
