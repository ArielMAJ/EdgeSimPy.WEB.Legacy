import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { memo, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Line, Path, Rect, Text as SvgText } from "react-native-svg";
import type { TermName } from "@/lib/glossary";
import { Label, Panel, Row, Text } from "../ui";
import { number } from "@/lib/format";
import { placeOf } from "@/lib/press-place";
import { font, useTheme } from "@/lib/theme";
import type { Frame, Trace } from "@/lib/trace";

const LEFT = 40;
const BOTTOM = 6;
const TOP = 10;

interface ChartsProps {
  trace: Trace;
  index: number;
  onStep: (index: number) => void;
}

const round = (value: number | null, unit: string) =>
  value === null
    ? i18n.t("viewer.noAnswers")
    : `${number(Math.round(value * 10) / 10)}${unit}`;

/** How each thing changed along the simulation, one below the other. */
export function StepCharts({
  trace,
  index,
  onStep,
  height,
}: ChartsProps & { height: number }) {
  const { t } = useTranslation();
  const { stats } = trace.frames[index];
  const shared = {
    frames: trace.frames,
    index,
    onStep,
    // Without the titles and what separates the three
    height: Math.max(44, Math.floor((height - 24) / 3 - 34)),
  };
  return (
    <Panel style={{ gap: 6 }}>
      <Chart
        {...shared}
        title={t("runs.heads.requests")}
        tip="request"
        now={t("viewer.requestsNow", {
          onTime: stats.answered - stats.late,
          late: stats.late,
          waiting: stats.waiting,
        })}
        highest={Math.max(
          1,
          ...trace.frames.map((f) => f.stats.answered + f.stats.waiting)
        )}
        unit=""
      />
      <Chart
        {...shared}
        title={t("runs.averageDelay")}
        tip="delay"
        now={round(stats.averageDelay, " ms")}
        value={(frame) => frame.stats.averageDelay}
        unit=" ms"
      />
      <Chart
        {...shared}
        title={t("viewer.cpuUse")}
        tip="cpuUse"
        now={round(stats.edgeCpuUse * 100, "%")}
        value={(frame) => frame.stats.edgeCpuUse * 100}
        unit="%"
      />
    </Panel>
  );
}

interface ChartProps {
  frames: Frame[];
  index: number;
  onStep: (index: number) => void;
  height: number;
  title: string;
  tip: TermName;
  now: string;
  unit: string;
  /** A line. Without it, bars split by outcome */
  value?: (frame: Frame) => number | null;
  highest?: number;
}

function Chart({
  frames,
  index,
  onStep,
  height,
  title,
  tip,
  now,
  unit,
  value,
  highest,
}: ChartProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const top = niceCeiling(
    highest ?? Math.max(1, ...frames.map((frame) => value!(frame) ?? 0))
  );
  const step = (width - LEFT) / frames.length;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Label kind="strong" tip={tip}>
          {title}
        </Label>
        <Text kind="small" tone="muted" numberOfLines={1}>
          {now}
        </Text>
      </Row>
      <Pressable
        accessibilityLabel={t("viewer.chartLabel", { title, now })}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onPress={(event) => {
          const place = placeOf(event);
          if (place) onStep(Math.floor((place.x - LEFT) / step));
        }}
      >
        {width > 0 && (
          <View pointerEvents="none">
            <Marks
              frames={frames}
              value={value}
              top={top}
              unit={unit}
              width={width}
              height={height}
            />
            <Svg width={width} height={height} style={{ position: "absolute" }}>
              <Line
                x1={LEFT + (index + 0.5) * step}
                x2={LEFT + (index + 0.5) * step}
                y1={0}
                y2={height}
                stroke={theme.ink}
                strokeWidth={2}
              />
            </Svg>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const Marks = memo(
  function Marks({
    frames,
    value,
    top,
    unit,
    width,
    height,
  }: {
    frames: Frame[];
    value?: (frame: Frame) => number | null;
    top: number;
    unit: string;
    width: number;
    height: number;
  }) {
    const theme = useTheme();
    const step = (width - LEFT) / frames.length;
    const y = (amount: number) =>
      height - BOTTOM - (amount / top) * (height - BOTTOM - TOP);
    return (
      <Svg width={width} height={height}>
        {[0, top / 2, top].map((tick) => (
          <Line
            key={tick}
            x1={LEFT}
            x2={width}
            y1={y(tick)}
            y2={y(tick)}
            stroke={theme.line}
          />
        ))}
        {[0, top].map((tick) => (
          <SvgText
            key={tick}
            x={LEFT - 6}
            y={y(tick) + 4}
            fontSize={11}
            fontFamily={font.regular}
            fill={theme.muted}
            textAnchor="end"
          >
            {`${number(tick)}${tick ? unit.trim() : ""}`}
          </SvgText>
        ))}
        {value ? (
          <Path
            d={linePath(frames.map(value), (i) => LEFT + (i + 0.5) * step, y)}
            stroke={theme.onTime}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          frames.flatMap(({ stats }, i) => {
            const onTime = stats.answered - stats.late;
            const x = LEFT + i * step;
            const barWidth = Math.max(1, step - (step > 4 ? 1 : 0));
            return [
              { from: 0, size: onTime, fill: theme.onTime },
              { from: onTime, size: stats.late, fill: theme.late },
              { from: stats.answered, size: stats.waiting, fill: theme.line },
            ]
              .filter(({ size }) => size > 0)
              .map(({ from, size, fill }) => (
                <Rect
                  key={`${i}-${from}`}
                  x={x}
                  y={y(from + size)}
                  width={barWidth}
                  height={Math.max(1, y(from) - y(from + size))}
                  fill={fill}
                />
              ));
          })
        )}
      </Svg>
    );
  },
  (before, after) =>
    before.frames === after.frames &&
    before.width === after.width &&
    before.height === after.height
);

/** Breaks the line where there is no value. */
function linePath(
  values: (number | null)[],
  x: (index: number) => number,
  y: (value: number) => number
): string {
  let path = "";
  let drawing = false;
  values.forEach((value, index) => {
    if (value === null) {
      drawing = false;
      return;
    }
    path += `${drawing ? "L" : "M"}${x(index)} ${y(value)}`;
    drawing = true;
  });
  return path;
}

function niceCeiling(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return (
    [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((m) => m >= value) ??
    value
  );
}
