import i18n from "@/i18n";
import { translateServer } from "@/i18n/server-messages";

export const BFF_URL = (
  process.env.EXPO_PUBLIC_BFF_URL ?? "http://localhost:5001"
).replace(/\/$/, "");

/**
 * Opens Vercel's protection of the BFF. Everyone who can open the page can read it,
 * so it is only for previews, which Vercel already closes to other people.
 */
const BFF_BYPASS_SECRET = process.env.EXPO_PUBLIC_BFF_BYPASS_SECRET;

// In the address and not in a header, because browsers first send an OPTIONS request,
// which has no custom headers and would be refused
const GRAPHQL_URL = `${BFF_URL}/graphql${
  BFF_BYPASS_SECRET ? `?x-vercel-protection-bypass=${BFF_BYPASS_SECRET}` : ""
}`;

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
    response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new ApiError(i18n.t("errors:offline"), "OFFLINE");
  }
  const result = await response.json().catch(() => null);
  const error = result?.errors?.[0];
  if (error) throw new ApiError(translateServer(error.message), error.code);
  if (!result?.data) {
    throw new ApiError(i18n.t("errors:badAnswer"), "BAD_ANSWER");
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
  "maxAccounts maxScenarios maxSavedRuns maxRunsAtOnce maxRunsPerDayOverall startingCredits";
const FEATURE =
  "key name description isOn rollout percentage people excludedPeople changedBy changedAt";
const LIMITS_IN_USE = `limits { ${LIMITS} } defaults { ${LIMITS} } accounts runsToday changedAt`;
const GRANT = "id email maxScenarios maxSavedRuns maxRunsAtOnce";

const PERSON = "id name email credits scenarios savedRuns runsStarted joinedAt";
const CREDIT_CHANGE = "id amount reason createdAt";

/** The most the services give at once */
export const PAGE_SIZE = 100;

export const queries = {
  currentUser: "{ currentUser { id name email isAdmin isEmailConfirmed } }",
  systemOwner: "{ systemOwner { name email donationUrl } }",
  acceptsAccounts: "{ acceptsAccounts }",
  activeFeatures: "{ activeFeatures }",
  features: `{ features { ${FEATURE} } }`,
  featureChanges: `query ($key: ID!) { featureChanges(key: $key) { ${FEATURE} } }`,
  admin: `{ limits { ${LIMITS_IN_USE} } grants { ${GRANT} } }`,
  scenarios: `query ($offset: Int!) { scenarios(limit: ${PAGE_SIZE}, offset: $offset) { ${SCENARIO} } }`,
  scenario: `query ($id: ID!) { scenario(id: $id) { ${SCENARIO} downloadUrl } }`,
  runs: `query ($offset: Int!) { runs(limit: ${PAGE_SIZE}, offset: $offset) { ${RUN} } }`,
  run: `query ($id: ID!) { run(id: $id) { ${RUN} } }`,
  runFiles: "query ($id: ID!) { run(id: $id) { traceUrl metricsUrl } }",
  usage: `{ usage { credits ${["scenarios", "savedRuns", "runsAtOnce"]
    .map((name) => `${name} { used limit }`)
    .join(" ")} } }`,
  creditHistory: `{ creditHistory { ${CREDIT_CHANGE} } }`,
  people: `query ($search: String!, $offset: Int!) { people(search: $search, offset: $offset) { ${PERSON} } }`,
  creditHistoryOf: `query ($personId: ID!) { creditHistory: creditHistoryOf(personId: $personId) { ${CREDIT_CHANGE} } }`,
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
  maxRunsAtOnce: number;
  maxRunsPerDayOverall: number;
  startingCredits: number;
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
  maxRunsAtOnce: number | null;
}

export interface Grant extends OwnLimits {
  id: string;
  email: string;
}

export type Rollout = "everyone" | "percentage" | "users";

/** Who has a feature */
export interface FeatureRules {
  /** Off is off for everyone, whatever the rest says */
  isOn: boolean;
  rollout: Rollout;
  percentage: number;
  /** Emails of who always has it, unless it is for everyone */
  people: string[];
  /** Emails of who never has it */
  excludedPeople: string[];
}

/** Something that admins can turn on and off */
export interface Feature extends FeatureRules {
  key: string;
  name: string;
  description: string;
  /** null when nobody ever changed it */
  changedBy: string | null;
  changedAt: string | null;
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
  /** Needed to run simulations */
  isEmailConfirmed: boolean;
}

export interface AccountUsage {
  scenarios: Usage;
  savedRuns: Usage;
  runsAtOnce: Usage;
  /** What is left. null for admins, who don't use them */
  credits: number | null;
}

export interface CreditChange {
  id: string;
  amount: number;
  reason: "welcome" | "gift" | "run" | "refund";
  createdAt: string;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  credits: number;
  scenarios: number;
  savedRuns: number;
  runsStarted: number;
  joinedAt: string;
}

export const mutations = {
  login: `mutation ($input: LoginRequestInput!) {
    loginRequest(input: $input) { accessToken expiresAt } }`,
  register: `mutation ($input: RegisterRequestInput!) {
    registerRequest(input: $input) { email } }`,
  sendEmailConfirmation: "mutation { sendEmailConfirmation }",
  confirmEmail: "mutation ($token: String!) { confirmEmail(token: $token) }",
  requestPasswordReset:
    "mutation ($email: String!) { requestPasswordReset(email: $email) }",
  resetPassword: `mutation ($token: String!, $password: String!) {
    resetPassword(token: $token, password: $password) }`,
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
  giveCredits: `mutation ($personId: ID!, $amount: Int!) {
    giveCredits(personId: $personId, amount: $amount) }`,
  changeFeature: `mutation ($key: ID!, $rules: FeatureInput!) { changeFeature(key: $key, rules: $rules) { ${FEATURE} } }`,
  deleteGrant: "mutation ($id: ID!) { deleteGrant(id: $id) }",
  deleteRun: "mutation ($id: ID!) { deleteRun(id: $id) }",
};
