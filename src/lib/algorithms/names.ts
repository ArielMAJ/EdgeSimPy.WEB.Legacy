import { useTranslation } from "react-i18next";
import type { RunInfo } from "@/lib/api";
import { useAlgorithms } from "@/lib/data";

/** "Ignis v1", or "Closest v3" for the ones of people. */
export function useAlgorithmNames() {
  const { t } = useTranslation();
  const examples = useAlgorithms().data;
  return (run: RunInfo): string =>
    t("algorithms.withVersion", {
      name:
        run.algorithmName ??
        examples?.find(({ id }) => id === run.algorithm)?.name ??
        run.algorithm,
      version: run.algorithmVersion,
    });
}
