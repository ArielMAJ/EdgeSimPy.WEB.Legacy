import { useMemo } from "react";
import { CityMap } from "../CityMap";
import { isCloud } from "@/lib/scenario/edit";
import {
  Point,
  Reference,
  Scenario,
  findItem,
  itemsOf,
} from "@/lib/scenario/types";
import type { Selection } from "@/lib/trace";

interface ScenarioMapProps {
  scenario: Scenario;
  selection?: Selection | null;
  onSelect?: (selection: Selection | null) => void;
  chosenPlace?: Point | null;
  onChoosePlace?: (at: Point) => void;
  height?: number;
  zoom?: boolean;
}

/** The starting point of a scenario, before any simulation. */
export function ScenarioMap({ scenario, ...props }: ScenarioMapProps) {
  const data = useMemo(
    () => ({
      places: itemsOf(scenario, "NetworkSwitch").map(({ attributes }) => ({
        id: attributes.id,
        at: attributes.coordinates as Point,
      })),
      links: itemsOf(scenario, "NetworkLink").flatMap((link) => {
        const nodes: Reference[] = link.relationships.nodes ?? [];
        return nodes.length === 2
          ? [
              {
                id: link.attributes.id,
                between: [nodes[0].id, nodes[1].id] as [number, number],
              },
            ]
          : [];
      }),
      servers: itemsOf(scenario, "EdgeServer").map((server) => {
        const station = findItem(
          scenario,
          "BaseStation",
          server.relationships.base_station?.id
        );
        return {
          id: server.attributes.id,
          at: server.attributes.coordinates as Point,
          cloud: isCloud(server),
          switch: station?.relationships.network_switch?.id ?? null,
          use: server.attributes.cpu_demand / (server.attributes.cpu || 1),
        };
      }),
      users: itemsOf(scenario, "User").map(({ attributes }) => ({
        id: attributes.id,
        at: attributes.coordinates as Point,
        outcome: "waiting" as const,
      })),
    }),
    [scenario]
  );
  return <CityMap {...data} {...props} />;
}
