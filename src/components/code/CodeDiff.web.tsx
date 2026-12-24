import { python } from "@codemirror/lang-python";
import { MergeView, unifiedMergeView } from "@codemirror/merge";
import { EditorState } from "@codemirror/state";
import { EditorView, lineNumbers } from "@codemirror/view";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useMode, useTheme } from "@/lib/theme";
import { look } from "./look";
import type { DiffProps } from "./types";

const UNCHANGED = { margin: 3, minSize: 6 };

/** What changed between two versions, like in a pull request. */
export function CodeDiff({ before, after, layout }: DiffProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const mode = useMode();
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const parent = place.current!;
    const common = [
      lineNumbers(),
      python(),
      EditorState.readOnly.of(true),
      EditorView.editable.of(false),
      EditorState.phrases.of({
        "$ unchanged lines": t("algorithms.unchangedLines"),
      }),
      look(mode, theme),
      EditorView.lineWrapping,
    ];
    const view =
      layout === "split"
        ? new MergeView({
            parent,
            a: { doc: before, extensions: common },
            b: { doc: after, extensions: common },
            collapseUnchanged: UNCHANGED,
            gutter: true,
          })
        : new EditorView({
            parent,
            doc: after,
            extensions: [
              common,
              unifiedMergeView({
                original: before,
                mergeControls: false,
                collapseUnchanged: UNCHANGED,
              }),
            ],
          });
    return () => view.destroy();
  }, [before, after, layout, mode, theme, t]);
  return <div ref={place} data-testid={`diff-${layout}`} />;
}
