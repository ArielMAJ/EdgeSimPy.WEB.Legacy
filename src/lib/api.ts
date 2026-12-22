export const BFF_URL = (
  process.env.EXPO_PUBLIC_BFF_URL ?? "http://localhost:5001"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string
  ) {
    super(message);
  }
}

export async function graphql<T>(
  query: string,
  variables: Record<string, unknown> = {},
  token?: string | null
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BFF_URL}/graphql`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new ApiError(
      "The server can't be reached. Check your connection.",
      "OFFLINE"
    );
  }
  const result = await response.json().catch(() => null);
  const error = result?.errors?.[0];
  if (error) throw new ApiError(error.message, error.code);
  if (!result?.data) {
    throw new ApiError("The server gave an unexpected answer.", "BAD_ANSWER");
  }
  return result.data;
}

// Types

export interface ScenarioInfo {
  id: string;
  name: string;
  description: string;
  ready: boolean;
  counts: { type: string; count: number }[];
  updatedAt: string;
}

export type RunStatus =
  "created" | "queued" | "running" | "succeeded" | "failed";

export interface RunSummary {
  steps: number;
  servers: number;
  services: number;
  users: number;
  placedServices: number;
  requests: number;
  answeredRequests: number;
  lateRequests: number;
  waitingRequests: number;
  onTimeRate: number | null;
  averageDelay: number | null;
  moves: number;
  averagePower: number;
  seconds: number;
}

export interface RunInfo {
  id: string;
  scenarioId: string;
  scenarioName: string;
  algorithm: string;
  maxSteps: number;
  seed: number;
  status: RunStatus;
  error: string | null;
  createdAt: string;
  summary: RunSummary | null;
}

export interface Algorithm {
  id: string;
  name: string;
  description: string;
}

const SCENARIO = "id name description ready counts { type count } updatedAt";
const SUMMARY =
  "steps servers services users placedServices requests answeredRequests lateRequests waitingRequests onTimeRate averageDelay moves averagePower seconds";
const RUN = `id scenarioId scenarioName algorithm maxSteps seed status error createdAt summary { ${SUMMARY} }`;

const LIMITS =
  "maxAccounts maxScenarios maxSavedRuns maxRunsPerDay maxRunsAtOnce maxRunsPerDayOverall";
const LIMITS_IN_USE = `limits { ${LIMITS} } defaults { ${LIMITS} } accounts runsToday changedAt`;
const GRANT = "id email maxScenarios maxSavedRuns maxRunsPerDay maxRunsAtOnce";

/** The most the services give at once */
export const PAGE_SIZE = 100;

export const queries = {
  currentUser: "{ currentUser { id name email isAdmin } }",
  systemOwner: "{ systemOwner { name email donationUrl } }",
  acceptsAccounts: "{ acceptsAccounts }",
  admin: `{ limits { ${LIMITS_IN_USE} } grants { ${GRANT} } }`,
  scenarios: `query ($offset: Int!) { scenarios(limit: ${PAGE_SIZE}, offset: $offset) { ${SCENARIO} } }`,
  scenario: `query ($id: ID!) { scenario(id: $id) { ${SCENARIO} downloadUrl } }`,
  runs: `query ($offset: Int!) { runs(limit: ${PAGE_SIZE}, offset: $offset) { ${RUN} } }`,
  run: `query ($id: ID!) { run(id: $id) { ${RUN} } }`,
  runFiles: "query ($id: ID!) { run(id: $id) { traceUrl metricsUrl } }",
  usage: `{ usage { ${["scenarios", "savedRuns", "runsToday", "runsAtOnce"]
    .map((name) => `${name} { used limit }`)
    .join(" ")} } }`,
  algorithms: "{ algorithms { id name description } }",
};

export interface Usage {
  used: number;
  /** null for admins, who have no limits */
  limit: number | null;
}

export interface Limits {
  maxAccounts: number;
  maxScenarios: number;
  maxSavedRuns: number;
  maxRunsPerDay: number;
  maxRunsAtOnce: number;
  maxRunsPerDayOverall: number;
}

export interface LimitsInUse {
  limits: Limits;
  defaults: Limits;
  accounts: number;
  runsToday: number;
  changedAt: string | null;
}

/** What one person has of their own. null is like everyone. */
export interface OwnLimits {
  maxScenarios: number | null;
  maxSavedRuns: number | null;
  maxRunsPerDay: number | null;
  maxRunsAtOnce: number | null;
}

export interface Grant extends OwnLimits {
  id: string;
  email: string;
}

export interface SystemOwner {
  name: string;
  email: string | null;
  donationUrl: string | null;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
}

export interface AccountUsage {
  scenarios: Usage;
  savedRuns: Usage;
  runsToday: Usage;
  runsAtOnce: Usage;
}

export const mutations = {
  login: `mutation ($input: LoginRequestInput!) {
    loginRequest(input: $input) { accessToken expiresAt } }`,
  register: `mutation ($input: RegisterRequestInput!) {
    registerRequest(input: $input) { email } }`,
  createScenario: `mutation ($input: ScenarioInput!) {
    createScenario(input: $input) { scenario { id } uploadUrl } }`,
  replaceScenarioFile: `mutation ($id: ID!) {
    replaceScenarioFile(id: $id) { scenario { id } uploadUrl } }`,
  completeScenario: `mutation ($id: ID!, $sizeBytes: Float!, $counts: [ItemCountInput!]!) {
    completeScenario(id: $id, sizeBytes: $sizeBytes, counts: $counts) { id } }`,
  updateScenario: `mutation ($id: ID!, $input: ScenarioInput!) {
    updateScenario(id: $id, input: $input) { id } }`,
  deleteScenario: "mutation ($id: ID!) { deleteScenario(id: $id) }",
  createRun: "mutation ($input: RunInput!) { createRun(input: $input) { id } }",
  startRun: "mutation ($id: ID!) { startRun(id: $id) { id } }",
  changeLimits: `mutation ($limits: LimitsInput!) {
    changeLimits(limits: $limits) { ${LIMITS_IN_USE} } }`,
  saveGrant: `mutation ($grant: GrantInput!) {
    saveGrant(grant: $grant) { ${GRANT} } }`,
  deleteGrant: "mutation ($id: ID!) { deleteGrant(id: $id) }",
  deleteRun: "mutation ($id: ID!) { deleteRun(id: $id) }",
};
