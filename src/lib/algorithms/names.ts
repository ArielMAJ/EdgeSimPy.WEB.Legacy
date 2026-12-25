import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import type { Algorithm, RunInfo } from "@/lib/api";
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

/**
 * The ones that come with the system are described in the language of the app, unless an
 * admin wrote something else.
 */
export function useDescribe() {
  const { t } = useTranslation();
  return ({ id, isExample, description }: Algorithm): string => {
    const key = `algorithms.hints.${id as "ignis"}` as const;
    const isAsItCame = isExample && i18n.getFixedT("en")(key) === description;
    return isAsItCame ? t(key) : description;
  };
}
