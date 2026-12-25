import { useTranslation } from "react-i18next";
import { type ReactNode, useMemo, useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { CityMap, MapServer, MapUser } from "../CityMap";
import { OutcomeLegend } from "../Legend";
import { Choice, Label, Panel, Row } from "../ui";
import { useIsWide } from "@/lib/theme";
import {
  Selection,
  Trace,
  buildRibbons,
  findRelated,
  outcomeOf,
} from "@/lib/trace";
import { Decisions, Inspector } from "./Inspector";
import { Ribbons } from "./Ribbons";
import { StepCharts } from "./StepCharts";
import type { Player } from "./usePlayer";

type Details = "step" | "notes";
type Tab = "map" | "timeline" | "charts" | "notes";
/** Height of the title, summary and buttons that stay around it */
const AROUND = 236;
const AROUND_PHONE = 400;

/** Everything about one step, with the whole run around it. */
export function Viewer({
  trace,
  player,
  children,
}: {
  trace: Trace;
  player: Player;
  /** On a phone, what comes right after the chosen view */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const screen = useWindowDimensions();
  const [side, setSide] = useState<Details>("step");
  const [tab, setTab] = useState<Tab>("map");
  const [selection, setSelection] = useState<Selection | null>(null);
  const { entities, frames } = trace;
  const frame = frames[player.index];

  const ribbons = useMemo(() => buildRibbons(trace), [trace]);
  const related = useMemo(
    () => (selection ? findRelated(trace, frame, selection) : null),
    [trace, frame, selection]
  );
  const servers = useMemo<MapServer[]>(
    () =>
      entities.servers.map((server, index) => ({
        ...server,
        use: frame.servers[index][0] / (server.cpu || 1),
      })),
    [entities, frame]
  );
  const users = useMemo<MapUser[]>(
    () =>
      entities.users.map(({ id }, index) => ({
        id,
        at: frame.users[index].at,
        outcome: outcomeOf(frame.users[index].requests),
      })),
    [entities, frame]
  );
  const moves = useMemo(() => {
    // Many services can take the same way, which only needs one arrow
    const unique = new Map(
      frame.services
        .filter(([, , target]) => target !== null)
        .map(([, from, to]) => [`${from}-${to}`, { from, to: to! }])
    );
    return [...unique.values()];
  }, [frame]);

  const follow = {
    trace,
    frame,
    selection,
    onSelect: setSelection,
    onStep: player.goTo,
  };
  const map = (height: number) => (
    <Panel style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: 6 }}>
      <Row wrap style={{ justifyContent: "space-between" }}>
        <OutcomeLegend />
        <Label kind="small" tone="muted" tip="mapHelp">
          {t("viewer.howToRead")}
        </Label>
      </Row>
      <CityMap
        height={height}
        zoom={!wide}
        places={entities.switches}
        links={entities.links}
        servers={servers}
        users={users}
        moves={moves}
        selection={selection}
        related={related}
        onSelect={setSelection}
      />
    </Panel>
  );
  const timeline = (height: number) => (
    <Ribbons
      height={height}
      ribbons={ribbons}
      servers={entities.servers}
      length={frames.length}
      index={player.index}
      selected={selection?.kind === "service" ? selection.id : null}
      related={related}
      onStep={player.goTo}
      onSelect={(id) => setSelection({ kind: "service", id })}
    />
  );
  const charts = (height: number) => (
    <StepCharts
      height={height}
      trace={trace}
      index={player.index}
      onStep={player.goTo}
    />
  );
  const details = (
    <Panel>
      {wide && (
        <Choice<Details>
          options={[
            { value: "step", label: t("viewer.thisStep") },
            { value: "notes", label: t("viewer.notes") },
          ]}
          value={side}
          onChange={setSide}
        />
      )}
      {wide && side === "notes" ? (
        <Decisions frame={frame} />
      ) : (
        <Inspector {...follow} />
      )}
    </Panel>
  );

  if (wide) {
    // Everything at once: the map and its details above, the whole run below
    const room = Math.max(560, screen.height - AROUND);
    const above = Math.round(room * 0.56);
    const below = room - above;
    return (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", gap: 12 }}>
          {map(above - 46)}
          <ScrollView
            style={{ flexGrow: 0, width: 320, maxHeight: above }}
            nestedScrollEnabled
          >
            {details}
          </ScrollView>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0 }}>{timeline(below - 66)}</View>
          <View style={{ width: "40%" }}>{charts(below)}</View>
        </View>
      </View>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <Choice<Tab>
        options={[
          { value: "map", label: t("viewer.map") },
          { value: "timeline", label: t("viewer.services") },
          { value: "charts", label: t("viewer.charts") },
          { value: "notes", label: t("viewer.notesTab") },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "map" && map(Math.max(300, screen.height - AROUND_PHONE))}
      {tab === "timeline" &&
        timeline(Math.max(260, screen.height - AROUND_PHONE - 20))}
      {tab === "charts" && charts(400)}
      {tab === "notes" && (
        <Panel>
          <Decisions frame={frame} />
        </Panel>
      )}
      {children}
      {(tab === "map" || tab === "timeline") && details}
    </View>
  );
}
