import type { ReactNode } from "react";
import { Pressable, type StyleProp, View, type ViewStyle } from "react-native";
import { Thumb, useSlide } from "./motion";

/** Two sides, where a press anywhere changes to the other. It can also be dragged. */
export function TwoWaySwitch({
  label,
  on,
  onChange,
  children,
  style,
  sideStyle,
  thumbStyle,
}: {
  /** What it means when it is on, which is the right side */
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** Draws both sides, from the one that looks chosen now */
  children: (shown: number) => [ReactNode, ReactNode];
  style: StyleProp<ViewStyle>;
  sideStyle: StyleProp<ViewStyle>;
  thumbStyle: StyleProp<ViewStyle>;
}) {
  const slide = useSlide({
    index: on ? 1 : 0,
    count: 2,
    onChange: (next) => onChange(next === 1),
  });
  const change = slide.pressed(() => onChange(!on));
  // Browsers only turn Enter into a press here, and people also expect the space bar
  const keyboard = {
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (event.key !== " ") return;
      event.preventDefault();
      change();
    },
  } as object;
  return (
    <View {...slide.around}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={label}
        aria-checked={on}
        onPress={change}
        {...keyboard}
        style={style}
      >
        <View style={{ flexDirection: "row" }} {...slide.row}>
          <Thumb position={slide.position} count={2} style={thumbStyle} />
          {children(slide.shown).map((side, i) => (
            <View
              key={i}
              style={[
                { alignItems: "center", justifyContent: "center" },
                sideStyle,
              ]}
            >
              {side}
            </View>
          ))}
        </View>
      </Pressable>
    </View>
  );
}
