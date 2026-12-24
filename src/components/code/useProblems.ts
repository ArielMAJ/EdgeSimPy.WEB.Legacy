import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { CodeProblem } from "@/lib/api";
import { lint } from "@/lib/algorithms/ruff";
import { useCheckAlgorithm } from "@/lib/data";
import type { Problem } from "./types";

const LINT_MS = 250;
/** The rules need the server, so they wait for a longer pause */
const RULES_MS = 1200;

const TEXTS = {
  import: "import",
  name: "name",
  async: "async",
  entry: "entry",
  "too-long": "tooLong",
} as const;

/** What is wrong with the code, updated while it is written. */
export function useProblems(code: string, enabled: boolean): Problem[] {
  const { t } = useTranslation();
  const check = useCheckAlgorithm();
  const latest = useRef(check);
  useEffect(() => {
    latest.current = check;
  });
  const [linted, setLinted] = useState<Problem[]>([]);
  const [refused, setRefused] = useState<CodeProblem[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let old = false;
    const soon = setTimeout(async () => {
      const found = await lint(code);
      if (!old) setLinted(found);
    }, LINT_MS);
    const later = setTimeout(async () => {
      // Without an answer, saving and running still check it
      const found = await latest.current(code).catch(() => null);
      if (!old && found) setRefused(found);
    }, RULES_MS);
    return () => {
      old = true;
      clearTimeout(soon);
      clearTimeout(later);
    };
  }, [code, enabled]);

  const hasSyntaxError = linted.some(
    ({ severity, rule }) =>
      severity === "error" && !/^[A-Z]+\d/.test(rule ?? "")
  );
  return [
    ...refused
      // Ruff explains these better
      .filter((found) => found.code !== "syntax" || !hasSyntaxError)
      .map((found): Problem => {
        const key = TEXTS[found.code as keyof typeof TEXTS];
        return {
          ...found,
          severity: "error",
          message: key
            ? t(`algorithms.rules.${key}`, { name: found.name ?? "" })
            : found.message,
        };
      }),
    ...linted,
  ].sort((a, b) => a.line - b.line || a.column - b.column);
}
