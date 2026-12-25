import Svg, { Circle, Path, Rect } from "react-native-svg";

/** The icon of the ARTA account, the same as in its site. */
export function ArtaMark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" aria-hidden>
      <Rect width={44} height={44} rx={12} fill="#1f5fae" />
      <Path
        d="M11 32 22 11l11 21"
        fill="none"
        stroke="#fff"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={22} cy={27} r={3.4} fill="#ffc46b" />
    </Svg>
  );
}
