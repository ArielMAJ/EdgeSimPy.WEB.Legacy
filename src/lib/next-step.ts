import type { Algorithm, RunInfo } from "./api";

export type NextStep =
  | {
      kind: "try";
      scenarioId: string;
      scenarioName: string;
      algorithm: Algorithm;
    }
  | { kind: "compare"; scenarioName: string; ids: string[] };

/**
 * What is worth doing after the last simulation: the same city with the algorithm that
 * is missing, or a comparison when all of them were used. `runs` has the newest first.
 */
export function findNextStep(
  runs: RunInfo[],
  algorithms: Algorithm[]
): NextStep | null {
  const last = runs.find((run) => run.summary);
  if (!last || algorithms.length < 2) return null;
  // Only the ones that can be compared with it, and the newest of each algorithm
  const alike = new Map<string, string>();
  for (const run of runs) {
    if (
      run.summary?.steps === last.summary?.steps &&
      run.scenarioId === last.scenarioId &&
      !alike.has(run.algorithmId)
    ) {
      alike.set(run.algorithmId, run.id);
    }
  }
  const { scenarioId, scenarioName } = last;
  const missing = algorithms.find(({ id }) => !alike.has(id));
  if (missing)
    return { kind: "try", scenarioId, scenarioName, algorithm: missing };
  return { kind: "compare", scenarioName, ids: [...alike.values()] };
}
