import type { GestureResponderEvent } from "react-native";

/**
 * Where something was pressed, from its top left. Phones and browsers call it different
 * names, and with the keyboard there is no place. What is inside of it must ignore
 * presses, or browsers count from there.
 */
export function placeOf({
  nativeEvent,
}: GestureResponderEvent): { x: number; y: number } | null {
  const { locationX, locationY, offsetX, offsetY } = nativeEvent as Partial<
    Record<"locationX" | "locationY" | "offsetX" | "offsetY", number>
  >;
  const x = locationX ?? offsetX;
  const y = locationY ?? offsetY;
  return x === undefined || y === undefined ? null : { x, y };
}
