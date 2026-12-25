import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { View, type ViewStyle } from "react-native";

/** Over everything, also the sheets, which the browser has at the end of the page. */
export function ToastLayer({
  style,
  children,
}: {
  style: ViewStyle;
  children: ReactNode;
}) {
  return createPortal(
    <View
      pointerEvents="box-none"
      style={[
        { position: "fixed", zIndex: 10_000 } as unknown as ViewStyle,
        style,
      ]}
    >
      {children}
    </View>,
    document.body
  );
}
