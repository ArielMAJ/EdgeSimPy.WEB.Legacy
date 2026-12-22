import { useMemo, useState } from "react";
import { View } from "react-native";
import { CityMap, MapServer, MapUser } from "../CityMap";
import { OutcomeLegend } from "../Legend";
import { Panel } from "../ui";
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

/** Everything about one step, with the whole run around it. */
export function Viewer({ trace, player }: { trace: Trace; player: Player }) {
  const wide = useIsWide();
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

  const details = (
    <>
      <Inspector
        trace={trace}
        frame={frame}
        selection={selection}
        onSelect={setSelection}
        onStep={player.goTo}
      />
      <Decisions frame={frame} />
    </>
  );

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: wide ? "row" : "column", gap: 16 }}>
        <View style={{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }}>
          <Panel>
            <CityMap
              places={entities.switches}
              links={entities.links}
              servers={servers}
              users={users}
              moves={moves}
              selection={selection}
              related={related}
              onSelect={setSelection}
            />
            <OutcomeLegend />
          </Panel>
          {!wide && details}
          <Ribbons
            ribbons={ribbons}
            servers={entities.servers}
            length={frames.length}
            index={player.index}
            selected={selection?.kind === "service" ? selection.id : null}
            related={related}
            onStep={player.goTo}
            onSelect={(id) => setSelection({ kind: "service", id })}
          />
        </View>
        {wide && <View style={{ width: 340, gap: 16 }}>{details}</View>}
      </View>
      <StepCharts trace={trace} index={player.index} onStep={player.goTo} />
    </View>
  );
}
