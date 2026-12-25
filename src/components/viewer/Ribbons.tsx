import { useTranslation } from "react-i18next";
import { memo, useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import { Choice, Label, Panel, Row } from "../ui";
import { font, useTheme } from "@/lib/theme";
import type { Related, Ribbon, ServerInfo } from "@/lib/trace";
import { placeOf } from "@/lib/press-place";

const ROW = 20;
const BAR = 15;
const LABEL = 30;

interface RibbonsProps {
  ribbons: Ribbon[];
  servers: ServerInfo[];
  length: number;
  index: number;
  selected: number | null;
  related: Related | null;
  onStep: (index: number) => void;
  onSelect: (service: number) => void;
  /** Of the lines, which scroll */
  height: number;
}

/** One ribbon per service: where it ran, and how its users were served. */
export function Ribbons({
  ribbons,
  servers,
  length,
  index,
  selected,
  related,
  onStep,
  onSelect,
  height,
}: RibbonsProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [order, setOrder] = useState<"trouble" | "id">("trouble");
  const rows = useMemo(
    () =>
      order === "id"
        ? ribbons
        : [...ribbons].sort((a, b) => b.troubledSteps - a.troubledSteps),
    [ribbons, order]
  );
  const cloud = useMemo(
    () => new Set(servers.filter((s) => s.cloud).map((s) => s.id)),
    [servers]
  );
  const chart = Math.max(0, width - LABEL);
  const step = chart / length;

  return (
    <Panel>
      <Row wrap style={{ justifyContent: "space-between" }}>
        <Label kind="heading" tip="timeline">
          {t("viewer.whereRan")}
        </Label>
        <View style={{ minWidth: 190 }}>
          <Choice
            options={[
              { value: "trouble", label: t("viewer.worstFirst") },
              { value: "id", label: t("viewer.inOrder") },
            ]}
            value={order}
            onChange={setOrder}
          />
        </View>
      </Row>
      <ScrollView
        nestedScrollEnabled
        style={{ maxHeight: height }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <Pressable
            accessibilityLabel={t("viewer.timelineLabel")}
            onPress={(event) => {
              const place = placeOf(event);
              if (!place) return;
              const { x, y } = place;
              const row = rows[Math.floor(y / ROW)];
              if (row) onSelect(row.service.id);
              if (x > LABEL) onStep(Math.floor((x - LABEL) / step));
            }}
          >
            <View pointerEvents="none">
              <Rows
                rows={rows}
                cloud={cloud}
                step={step}
                width={width}
                selected={selected}
                related={related}
              />
              <Svg
                width={width}
                height={rows.length * ROW}
                style={{ position: "absolute" }}
              >
                <Line
                  x1={LABEL + (index + 0.5) * step}
                  x2={LABEL + (index + 0.5) * step}
                  y1={0}
                  y2={rows.length * ROW}
                  stroke={theme.ink}
                  strokeWidth={2}
                />
              </Svg>
            </View>
          </Pressable>
        )}
      </ScrollView>
    </Panel>
  );
}

/** Kept apart from the line of the current step, which changes all the time. */
const Rows = memo(
  function Rows({
    rows,
    cloud,
    step,
    width,
    selected,
    related,
  }: {
    rows: Ribbon[];
    cloud: Set<number>;
    step: number;
    width: number;
    selected: number | null;
    related: Related | null;
  }) {
    const theme = useTheme();
    return (
      <Svg width={width} height={rows.length * ROW}>
        {rows.map(({ service, segments }, row) => (
          <G
            key={service.id}
            opacity={related && !related.services.has(service.id) ? 0.3 : 1}
          >
            {selected === service.id && (
              <Rect
                x={0}
                y={row * ROW}
                width={width}
                height={ROW}
                rx={3}
                fill={theme.highlight}
                opacity={0.35}
              />
            )}
            <SvgText
              x={LABEL - 8}
              y={row * ROW + 14}
              fontSize={12}
              fontFamily={font.medium}
              fill={theme.ink}
              textAnchor="end"
            >
              {service.id}
            </SvgText>
            {segments.map((segment) => {
              const x = LABEL + segment.from * step;
              const size = (segment.to - segment.from) * step;
              const solid =
                segment.outcome === "late" || segment.outcome === "onTime";
              const label =
                segment.server === null
                  ? ""
                  : cloud.has(segment.server)
                    ? "C"
                    : String(segment.server);
              return (
                <G key={segment.from}>
                  <Rect
                    x={x + 0.5}
                    y={row * ROW + (ROW - BAR) / 2}
                    width={Math.max(1, size - 1)}
                    height={BAR}
                    rx={2}
                    fill={
                      segment.outcome === "late"
                        ? theme.late
                        : segment.outcome === "onTime"
                          ? theme.onTime
                          : theme.sunken
                    }
                    stroke={solid ? undefined : theme.line}
                    strokeWidth={solid ? 0 : 1}
                  />
                  {segment.moving && (
                    <Rect
                      x={x + 0.5}
                      y={row * ROW + (ROW + BAR) / 2 - 4}
                      width={Math.max(1, size - 1)}
                      height={4}
                      fill={theme.ink}
                    />
                  )}
                  {label !== "" && size > label.length * 8 + 6 && (
                    <SvgText
                      x={x + 5}
                      y={row * ROW + 14}
                      fontSize={12}
                      fontFamily={font.bold}
                      fill={solid ? "#FFFFFF" : theme.muted}
                    >
                      {label}
                    </SvgText>
                  )}
                </G>
              );
            })}
          </G>
        ))}
      </Svg>
    );
  },
  (before, after) =>
    before.rows === after.rows &&
    before.width === after.width &&
    before.step === after.step &&
    before.selected === after.selected &&
    // A new set with the same services looks the same
    String(before.related && [...before.related.services]) ===
      String(after.related && [...after.related.services])
);
