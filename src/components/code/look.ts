import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import type { Mode, Theme } from "@/lib/theme";
import { font } from "@/lib/theme";

const MONO =
  'ui-monospace, "Cascadia Code", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

/** The colours that people know from their editors, dark enough to read in each mode. */
const COLORS = {
  light: {
    keyword: "#8250A8",
    definition: "#7A5A00",
    type: "#1F7A6C",
    text: "#A1361F",
    number: "#0B7A43",
    comment: "#4F7A4F",
    name: "#14508C",
    operator: "#33485A",
    selection: "#C5DCF7",
    added: "#DDF4E4",
    addedText: "#A9E2BB",
    removed: "#FBE3E0",
    removedText: "#F5B9B1",
  },
  dark: {
    keyword: "#D08FD8",
    definition: "#E2D79A",
    type: "#5FD0B8",
    text: "#E0A287",
    number: "#B9D3A4",
    comment: "#7FA874",
    name: "#9CD3F5",
    operator: "#C3D2DD",
    selection: "#28507A",
    added: "#143726",
    addedText: "#1F6B42",
    removed: "#3E2123",
    removedText: "#7E3230",
  },
} as const;

export function look(mode: Mode, theme: Theme): Extension {
  const color = COLORS[mode];
  return [
    EditorView.theme(
      {
        "&": {
          color: theme.ink,
          backgroundColor: theme.surface,
          fontSize: "13px",
          height: "100%",
        },
        "&.cm-focused": { outline: "none" },
        ".cm-scroller": { fontFamily: MONO, lineHeight: "1.6" },
        ".cm-content": {
          caretColor: theme.accent,
          // Only one line more than the code
          paddingBottom: "1.6em",
        },
        ".cm-cursor": { borderLeftColor: theme.accent, borderLeftWidth: "2px" },
        "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection":
          { backgroundColor: `${color.selection} !important` },
        ".cm-gutters": {
          backgroundColor: theme.surface,
          color: theme.waiting,
          border: "none",
        },
        ".cm-activeLine": { backgroundColor: `${theme.ground}88` },
        ".cm-activeLineGutter": {
          backgroundColor: "transparent",
          color: theme.ink,
        },
        ".cm-foldPlaceholder": {
          backgroundColor: theme.accentSoft,
          border: "none",
          color: theme.ink,
          padding: "0 6px",
        },
        ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": {
          backgroundColor: theme.accentSoft,
          outline: `1px solid ${theme.accent}`,
        },
        ".cm-selectionMatch": { backgroundColor: `${color.selection}88` },
        ".cm-searchMatch": { backgroundColor: `${theme.highlight}66` },
        ".cm-searchMatch-selected": { backgroundColor: theme.highlight },
        ".cm-tooltip": {
          backgroundColor: theme.surface,
          color: theme.ink,
          border: `1px solid ${theme.line}`,
          borderRadius: "8px",
          overflow: "hidden",
          boxShadow: "0 6px 20px rgba(0,0,0,.18)",
        },
        ".cm-tooltip-autocomplete > ul": {
          fontFamily: MONO,
          maxHeight: "16em",
        },
        ".cm-tooltip-autocomplete > ul > li": { padding: "4px 8px" },
        ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
          backgroundColor: theme.accentSoft,
          color: theme.ink,
        },
        ".cm-completionDetail": { color: theme.muted, fontStyle: "normal" },
        ".cm-completionInfo, .cm-explanation, .cm-diagnostic": {
          fontFamily: font.regular,
          fontSize: "13px",
          lineHeight: "1.45",
          padding: "8px 10px",
          maxWidth: "380px",
        },
        // The same width wherever it opens, so it is already right when it appears
        ".cm-explanation": {
          boxSizing: "border-box",
          width: "min(340px, calc(100vw - 32px))",
        },
        ".cm-explanation code": { fontFamily: MONO, whiteSpace: "pre-wrap" },
        ".cm-explanation p": { margin: "6px 0 0", color: theme.muted },
        ".cm-diagnostic-error": { borderLeftColor: theme.danger },
        ".cm-diagnostic-warning": { borderLeftColor: theme.highlight },
        ".cm-panels": {
          backgroundColor: theme.sunken,
          color: theme.ink,
          borderColor: theme.edge,
        },
        ".cm-panel.cm-search input, .cm-panel.cm-search button": {
          fontFamily: font.regular,
          fontSize: "13px",
          color: theme.ink,
          background: theme.surface,
          border: `1px solid ${theme.line}`,
          borderRadius: "6px",
          padding: "4px 8px",
        },
        // Differences
        "&.cm-merge-b .cm-changedLine, .cm-insertedLine, .cm-changedLine": {
          backgroundColor: `${color.added} !important`,
        },
        "&.cm-merge-a .cm-changedLine, .cm-deletedChunk": {
          backgroundColor: `${color.removed} !important`,
        },
        ".cm-deletedChunk": { paddingLeft: "6px" },
        "&.cm-merge-b .cm-changedText, .cm-changedLine .cm-changedText, .cm-insertedLine .cm-changedText":
          { background: `${color.addedText} !important` },
        "&.cm-merge-a .cm-changedText, .cm-deletedChunk .cm-deletedText": {
          background: `${color.removedText} !important`,
        },
        ".cm-collapsedLines": {
          color: theme.muted,
          background: theme.sunken,
          fontFamily: font.regular,
          padding: "6px 12px",
        },
      },
      { dark: mode === "dark" }
    ),
    syntaxHighlighting(
      HighlightStyle.define([
        {
          tag: [t.keyword, t.modifier, t.controlKeyword, t.operatorKeyword],
          color: color.keyword,
        },
        {
          tag: [
            t.function(t.variableName),
            t.function(t.propertyName),
            t.function(t.definition(t.variableName)),
          ],
          color: color.definition,
        },
        {
          tag: [t.className, t.definition(t.className), t.typeName],
          color: color.type,
        },
        { tag: [t.string, t.special(t.string)], color: color.text },
        { tag: [t.number, t.bool, t.null], color: color.number },
        { tag: t.comment, color: color.comment, fontStyle: "italic" },
        { tag: [t.variableName, t.propertyName], color: color.name },
        { tag: [t.operator, t.punctuation, t.bracket], color: color.operator },
        { tag: [t.self, t.atom], color: color.keyword },
        { tag: t.invalid, color: theme.danger },
      ])
    ),
  ];
}
