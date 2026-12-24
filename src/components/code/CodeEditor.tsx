import { type Ref, useImperativeHandle, useState } from "react";
import { TextInput } from "react-native";
import { useTheme } from "@/lib/theme";
import type { EditorHandle, EditorProps } from "./types";

/** On the phone app, a plain field. The web has its own file, with a real editor. */
export function CodeEditor({
  ref,
  initial,
  label,
  readOnly,
  onChange,
}: EditorProps & { ref?: Ref<EditorHandle> }) {
  const theme = useTheme();
  const [code, setCode] = useState(initial);
  const change = (next: string) => {
    setCode(next);
    onChange?.(next);
  };
  useImperativeHandle(ref, () => ({ setCode: change, goTo: () => undefined }));
  return (
    <TextInput
      accessibilityLabel={label}
      multiline
      editable={!readOnly}
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      value={code}
      onChangeText={change}
      style={{
        flex: 1,
        padding: 12,
        color: theme.ink,
        fontFamily: "monospace",
        fontSize: 13,
        textAlignVertical: "top",
      }}
    />
  );
}
