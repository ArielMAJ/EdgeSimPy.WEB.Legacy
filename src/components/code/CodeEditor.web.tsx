import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from "@codemirror/autocomplete";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import {
  globalCompletion,
  localCompletionSource,
  python,
  pythonLanguage,
} from "@codemirror/lang-python";
import {
  bracketMatching,
  codeFolding,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
} from "@codemirror/language";
import { lintGutter, lintKeymap, setDiagnostics } from "@codemirror/lint";
import {
  highlightSelectionMatches,
  search,
  searchKeymap,
} from "@codemirror/search";
import { Compartment, EditorState, type Text } from "@codemirror/state";
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection,
  tooltips,
} from "@codemirror/view";
import { indentationMarkers } from "@replit/codemirror-indentation-markers";
import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useMode, useTheme } from "@/lib/theme";
import { look } from "./look";
import { completeEdgeSimPy, explainOnHover } from "./python";
import type { EditorHandle, EditorProps, Problem } from "./types";

/** Where a line and a column are in the text, even if it changed since. */
function offsetOf(text: Text, line: number, column: number): number {
  const at = text.line(Math.min(Math.max(1, line), text.lines));
  return Math.min(at.from + Math.max(0, column - 1), at.to);
}

const diagnosticOf = (text: Text, problem: Problem) => {
  const from = offsetOf(text, problem.line, problem.column);
  const to = offsetOf(text, problem.endLine, problem.endColumn);
  return {
    from,
    to: Math.max(from, to),
    severity: problem.severity,
    message: problem.message,
    source: problem.rule,
  };
};

export function CodeEditor({
  ref,
  ...props
}: EditorProps & { ref?: Ref<EditorHandle> }) {
  const { initial, label, readOnly = false, problems } = props;
  const theme = useTheme();
  const mode = useMode();
  const place = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<EditorView | null>(null);
  const [colors] = useState(() => new Compartment());
  // The editor is made only once, and always calls the last ones
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const run = (name: "onSave" | "onRun" | "onFormat") => () => {
      latest.current[name]?.();
      return true;
    };
    const editor = new EditorView({
      parent: place.current!,
      state: EditorState.create({
        doc: initial,
        extensions: [
          keymap.of([
            { key: "Mod-s", preventDefault: true, run: run("onSave") },
            { key: "Mod-Enter", preventDefault: true, run: run("onRun") },
            { key: "Shift-Alt-f", preventDefault: true, run: run("onFormat") },
            { key: "Tab", run: acceptCompletion },
          ]),
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightSpecialChars(),
          history(),
          foldGutter(),
          codeFolding(),
          drawSelection(),
          EditorState.allowMultipleSelections.of(true),
          indentUnit.of("    "),
          indentOnInput(),
          bracketMatching(),
          rectangularSelection(),
          crosshairCursor(),
          highlightActiveLine(),
          highlightSelectionMatches(),
          indentationMarkers(),
          search({ top: true }),
          // Away from the sides of the screen
          tooltips({
            tooltipSpace: () => ({
              top: 8,
              left: 8,
              bottom: window.innerHeight - 8,
              right: window.innerWidth - 8,
            }),
          }),
          python(),
          explainOnHover,
          readOnly
            ? [EditorState.readOnly.of(true)]
            : [
                closeBrackets(),
                lintGutter(),
                autocompletion({
                  icons: true,
                  override: [
                    completeEdgeSimPy,
                    localCompletionSource,
                    globalCompletion,
                  ],
                }),
                pythonLanguage.data.of({
                  closeBrackets: { brackets: ["(", "[", "{", "'", '"', '"""'] },
                }),
              ],
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...foldKeymap,
            ...completionKeymap,
            ...lintKeymap,
            indentWithTab,
          ]),
          EditorView.contentAttributes.of({
            "aria-label": label,
            spellcheck: "false",
            autocorrect: "off",
            autocapitalize: "off",
          }),
          colors.of([]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              latest.current.onChange?.(update.state.doc.toString());
            }
            if (update.docChanged || update.selectionSet) {
              const { head } = update.state.selection.main;
              const line = update.state.doc.lineAt(head);
              latest.current.onMove?.({
                line: line.number,
                column: head - line.from + 1,
              });
            }
          }),
        ],
      }),
    });
    setView(editor);
    // The list of problems takes some of the room, maybe where they are writing
    const resized = new ResizeObserver(() => {
      if (!editor.hasFocus) return;
      const { head } = editor.state.selection.main;
      editor.dispatch({ effects: EditorView.scrollIntoView(head) });
    });
    resized.observe(place.current!);
    return () => {
      resized.disconnect();
      editor.destroy();
    };
    // `key` makes a new one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    view?.dispatch({ effects: colors.reconfigure(look(mode, theme)) });
  }, [view, colors, mode, theme]);

  useEffect(() => {
    if (!view || !problems) return;
    const found = problems.map((it) => diagnosticOf(view.state.doc, it));
    view.dispatch(setDiagnostics(view.state, found));
  }, [view, problems]);

  useImperativeHandle(
    ref,
    () => ({
      setCode: (code) => {
        if (!view || view.state.doc.toString() === code) return;
        const { head } = view.state.selection.main;
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: code },
          selection: { anchor: Math.min(head, code.length) },
        });
        view.focus();
      },
      goTo: (line, column = 1) => {
        if (!view) return;
        const anchor = offsetOf(view.state.doc, line, column);
        view.dispatch({
          selection: { anchor },
          effects: EditorView.scrollIntoView(anchor, { y: "center" }),
        });
        view.focus();
      },
    }),
    [view]
  );

  // Exactly the room there is, as it scrolls by itself
  return <div ref={place} style={{ position: "absolute", inset: 0 }} />;
}
