import type { Algorithm, RunInfo, ScenarioInfo } from "../../src/lib/api";
import { buildScenario, DEFAULT_SETTINGS } from "../../src/lib/scenario/build";
import type { Trace } from "../../src/lib/trace";

/** What the BFF answers about someone's things. Each test says what is different */

const shared = {
  mine: true,
  ownerName: "Ana",
  ownerEmail: null,
  visibility: "private" as const,
};

export const scenario = (more: Partial<ScenarioInfo> = {}): ScenarioInfo => ({
  ...shared,
  id: "s1",
  name: "Lab",
  description: "Six servers",
  ready: true,
  counts: [
    { type: "EdgeServer", count: 6 },
    { type: "User", count: 3 },
  ],
  updatedAt: "2026-12-20T10:00:00Z",
  ...more,
});

export const algorithm = (more: Partial<Algorithm> = {}): Algorithm => ({
  ...shared,
  id: "a1",
  name: "Closest",
  description: "Looks for the closest server",
  isExample: false,
  latestVersion: 3,
  basedOn: null,
  paper: null,
  license: null,
  sourceUrl: null,
  isWaiting: false,
  createdAt: "2026-12-20T10:00:00Z",
  updatedAt: "2026-12-20T10:00:00Z",
  ...more,
});

export const example = (id: string, name: string) =>
  algorithm({
    id,
    name,
    mine: false,
    isExample: true,
    visibility: "public",
    latestVersion: 1,
    description: `How ${name} decides`,
  });
export const examples = [example("ignis", "Ignis"), example("thea", "Thea")];

export const summary = {
  steps: 3,
  servers: 2,
  services: 2,
  users: 2,
  placedServices: 2,
  requests: 100,
  answeredRequests: 90,
  lateRequests: 10,
  waitingRequests: 10,
  onTimeRate: 0.8,
  averageDelay: 20.5,
  moves: 1,
  averagePower: 300.4,
  seconds: 2,
};

export const run = (more: Partial<RunInfo> = {}): RunInfo => ({
  ...shared,
  id: "r1",
  scenarioId: "s1",
  scenarioName: "Lab",
  algorithm: "ignis",
  algorithmId: "ignis",
  algorithmName: null,
  algorithmVersion: 1,
  maxSteps: 60,
  seed: 1,
  status: "succeeded",
  error: null,
  createdAt: "2026-12-20T10:00:00Z",
  summary,
  ...more,
});

/** Two servers, two services and two users, in three steps */
export const trace = (): Trace => ({
  version: 1,
  run: { algorithm: "ignis", seed: 1, maxSteps: 60 },
  entities: {
    servers: [
      {
        id: 1,
        name: "E5430",
        at: [0, 0],
        cpu: 8,
        memory: 1024,
        disk: 1,
        cloud: false,
        switch: 1,
      },
      {
        id: 2,
        name: "CLOUD",
        at: [2, 0],
        cpu: 100,
        memory: 9999,
        disk: 1,
        cloud: true,
        switch: 2,
      },
    ],
    services: [
      { id: 1, name: "api", cpu: 2, memory: 512, app: 1, users: [1] },
      { id: 2, name: "video", cpu: 9, memory: 512, app: 2, users: [2] },
    ],
    users: [
      { id: 1, slas: { 1: 30 }, apps: [1] },
      { id: 2, slas: { 2: 30 }, apps: [2] },
    ],
    switches: [
      { id: 1, at: [0, 0] },
      { id: 2, at: [2, 0] },
    ],
    links: [{ id: 1, between: [1, 2], delay: 10 }],
  },
  frames: [
    {
      step: 1,
      servers: [
        [0, 0, 0, 100],
        [0, 0, 0, 0],
      ],
      services: [
        ["placing", null, 1],
        ["unplaced", null, null],
      ],
      users: [
        { at: [0, 0], requests: [[1, null, false, []]] },
        { at: [2, 0], requests: [] },
      ],
      events: [{ type: "placing", service: 1, from: null, to: 1 }],
      decisions: [
        "[IGNIS] [STEP 1]",
        "[Agent 1] Chose server 1",
        "[Agent 2] No actions",
      ],
      omittedDecisions: 0,
      stats: {
        answered: 0,
        waiting: 1,
        late: 0,
        averageDelay: null,
        placed: 0,
        moving: 0,
        edgeCpuUse: 0,
        power: 100,
      },
    },
    {
      step: 2,
      servers: [
        [11, 512, 0, 150],
        [0, 0, 0, 0],
      ],
      services: [
        ["hosted", 1, null],
        ["moving", 1, 2],
      ],
      users: [
        { at: [0, 0], requests: [[1, 5, false, [1]]] },
        { at: [2, 0], requests: [[2, 40, true, [2, 1]]] },
      ],
      events: [
        { type: "placed", service: 1, from: null, to: 1 },
        { type: "moving", service: 2, from: 1, to: 2 },
      ],
      decisions: [],
      omittedDecisions: 4,
      stats: {
        answered: 2,
        waiting: 0,
        late: 1,
        averageDelay: 22.5,
        placed: 1,
        moving: 1,
        edgeCpuUse: 0.25,
        power: 150,
      },
    },
    {
      step: 3,
      servers: [
        [2, 512, 0, 150],
        [9, 512, 0, 0],
      ],
      services: [
        ["hosted", 1, null],
        ["hosted", 2, null],
      ],
      users: [
        { at: [0, 0], requests: [[1, 5, false, [1]]] },
        { at: [2, 0], requests: [[2, 10, false, [2]]] },
      ],
      events: [],
      decisions: [],
      omittedDecisions: 0,
      stats: {
        answered: 2,
        waiting: 0,
        late: 0,
        averageDelay: 7.5,
        placed: 2,
        moving: 0,
        edgeCpuUse: 0.25,
        power: 150,
      },
    },
  ],
  summary,
});

export const city = () => buildScenario(DEFAULT_SETTINGS);
