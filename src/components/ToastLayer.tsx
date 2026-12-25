import type { ReactNode } from "react";
import { View, type ViewStyle } from "react-native";

/** Over everything in the window that it is in. */
export function ToastLayer({
  style,
  children,
}: {
  style: ViewStyle;
  children: ReactNode;
}) {
  return (
    <View
      pointerEvents="box-none"
      style={[{ position: "absolute", zIndex: 1 }, style]}
    >
      {children}
    </View>
  );
}
