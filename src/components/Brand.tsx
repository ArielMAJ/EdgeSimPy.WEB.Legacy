import { View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { APP_NAME } from "@/lib/about";
import { NIGHT } from "./auth/LiveCity";
import { Text } from "./ui";

/** The name of the system, with a server and the people around it. */
export function Brand() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Svg width={28} height={28} viewBox="0 0 28 28" aria-hidden>
        <Line x1={14} y1={14} x2={5} y2={5} stroke={NIGHT.quiet} />
        <Line x1={14} y1={14} x2={24} y2={8} stroke={NIGHT.quiet} />
        <Line x1={14} y1={14} x2={9} y2={24} stroke={NIGHT.quiet} />
        <Rect x={9} y={9} width={10} height={10} rx={3} fill={NIGHT.server} />
        <Circle cx={5} cy={5} r={3} fill={NIGHT.onTime} />
        <Circle cx={24} cy={8} r={3} fill={NIGHT.onTime} />
        <Circle cx={9} cy={24} r={3} fill={NIGHT.late} />
      </Svg>
      <Text kind="heading" style={{ color: NIGHT.text }}>
        {APP_NAME}
      </Text>
    </View>
  );
}
