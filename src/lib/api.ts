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
    readonly code: string,
    /** `REPLACED` when the login ended because of another one */
    readonly reason?: string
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
        // The one that is on, chosen or found out, for the emails. Browsers let it through
        // without asking the server first
        "Accept-Language": i18n.language,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new ApiError(i18n.t("errors:offline"), "OFFLINE");
  }
  const result = await response.json().catch(() => null);
  const error = result?.errors?.[0];
  if (error) {
    throw new ApiError(
      translateServer(error.message),
      error.code,
      error.reason
    );
  }
  if (!result?.data) {
    throw new ApiError(i18n.t("errors:badAnswer"), "BAD_ANSWER");
  }
  return result.data;
}

// Types

/** Whose things a list has */
export type Scope = "mine" | "shared" | "public" | "available" | "everyone";
export type Visibility = "private" | "public";
/** What can be shared */
export type Shareable = "algorithm" | "scenario" | "run";

export interface Shared {
  /** Only its owner can change it */
  mine: boolean;
  ownerName: string;
  /** Only for admins */
  ownerEmail: string | null;
  visibility: Visibility;
}

export interface Sharing {
  visibility: Visibility;
  emails: string[];
}

export interface ScenarioInfo extends Shared {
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

export interface RunInfo extends Shared {
  id: string;
  scenarioId: string;
  scenarioName: string;
  /** An example, by its id, or `custom` */
  algorithm: string;
  /** To open it. It may have been deleted, or be private */
  algorithmId: string;
  /** null for examples */
  algorithmName: string | null;
  algorithmVersion: number;
  maxSteps: number;
  seed: number;
  status: RunStatus;
  error: string | null;
  createdAt: string;
  summary: RunSummary | null;
}

/** About an algorithm. What isn't known is empty */
export interface Paper {
  url: string;
  title: string;
  authors: string;
  abstract: string;
}

/** Asking an admin to show an algorithm to everyone */
export interface Publication {
  id: string;
  status: "pending" | "approved" | "refused";
  paper: Paper | null;
  /** Why it was refused */
  reason: string;
  askedAt: string;
}

export interface PublicationRequest extends Publication {
  algorithmId: string;
  algorithmName: string;
  algorithmDescription: string;
  ownerName: string;
  ownerEmail: string | null;
}

export interface Algorithm extends Shared {
  id: string;
  name: string;
  description: string;
  /** It came with the system, so nobody changes it */
  isExample: boolean;
  latestVersion: number;
  basedOn: string | null;
  paper: Paper | null;
  /** Of the code of others that it was adapted from, and where that code is */
  license: string | null;
  sourceUrl: string | null;
  /** For an admin to show it to everyone. It already opens by its link */
  isWaiting: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AlgorithmVersion {
  number: number;
  note: string;
  createdAt: string | null;
}

export interface AlgorithmCode extends AlgorithmVersion {
  code: string;
}

/** What stops some code from running in the simulator */
export interface CodeProblem {
  code: string;
  message: string;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  name: string | null;
}

const SHARED = "mine ownerName ownerEmail visibility";
const SCENARIO = `id name description ready counts { type count } updatedAt ${SHARED}`;
const SUMMARY =
  "steps servers services users placedServices requests answeredRequests lateRequests waitingRequests onTimeRate averageDelay moves averagePower seconds";
const PAPER = "url title authors abstract";
const PUBLICATION = `id status reason askedAt paper { ${PAPER} }`;
const ALGORITHM = `id name description isExample latestVersion basedOn license sourceUrl isWaiting paper { ${PAPER} } createdAt updatedAt ${SHARED}`;
const VERSION = "number note createdAt";
const RUN = `id scenarioId scenarioName algorithm algorithmId algorithmName algorithmVersion ${SHARED} maxSteps seed status error createdAt summary { ${SUMMARY} }`;

const LIMITS =
  "maxAccounts maxScenarios maxAlgorithms maxSavedRuns maxRunsAtOnce maxRunsPerDayOverall startingCredits";
const FEATURE =
  "key name description isOn rollout percentage people excludedPeople changedBy changedAt";
const LIMITS_IN_USE = `limits { ${LIMITS} } defaults { ${LIMITS} } accounts runsToday changedAt`;
const GRANT = "id email maxScenarios maxAlgorithms maxSavedRuns maxRunsAtOnce";

const PERSON = "id name email credits scenarios savedRuns runsStarted joinedAt";
const CREDIT_CHANGE = "id amount reason createdAt";

/** The most the services give at once */
export const PAGE_SIZE = 100;

const LIST = "$offset: Int!, $scope: Scope!, $search: String!";
const LISTED = `limit: ${PAGE_SIZE}, offset: $offset, scope: $scope, search: $search`;

/** Where a login of somewhere else begins */
const PLACE = "authorizeUrl clientId";

export const queries = {
  closedTips: "{ closedTips }",
  currentUser: "{ currentUser { name email isAdmin isEmailConfirmed } }",
  systemOwner: "{ systemOwner { name email donationUrl } }",
  acceptsAccounts: "{ acceptsAccounts }",
  loginOptions: `{ loginOptions { password arta { ${PLACE} }
    google { ${PLACE} } apple { ${PLACE} } registration } }`,
  connectedLogins: "{ connectedLogins { providers hasPassword } }",
  activeFeatures: "{ activeFeatures }",
  features: `{ features { ${FEATURE} } }`,
  featureChanges: `query ($key: ID!) { featureChanges(key: $key) { ${FEATURE} } }`,
  admin: `{ limits { ${LIMITS_IN_USE} } grants { ${GRANT} } }`,
  scenarios: `query (${LIST}) { scenarios(${LISTED}) { ${SCENARIO} } }`,
  scenario: `query ($id: ID!) { scenario(id: $id) { ${SCENARIO} downloadUrl } }`,
  runs: `query (${LIST}) { runs(${LISTED}) { ${RUN} } }`,
  run: `query ($id: ID!) { run(id: $id) { ${RUN} } }`,
  runFiles: "query ($id: ID!) { run(id: $id) { traceUrl metricsUrl } }",
  usage: `{ usage { credits ${[
    "scenarios",
    "algorithms",
    "savedRuns",
    "runsAtOnce",
  ]
    .map((name) => `${name} { used limit }`)
    .join(" ")} } }`,
  creditHistory: `{ creditHistory { ${CREDIT_CHANGE} } }`,
  people: `query ($search: String!, $offset: Int!) { people(search: $search, offset: $offset) { ${PERSON} } }`,
  creditHistoryOf: `query ($personId: ID!) { creditHistory: creditHistoryOf(personId: $personId) { ${CREDIT_CHANGE} } }`,
  /** The examples */
  algorithms: `{ algorithms { ${ALGORITHM} } }`,
  savedAlgorithms: `query (${LIST}) { savedAlgorithms(${LISTED}) { ${ALGORITHM} } }`,
  algorithm: `query ($id: ID!) { algorithm(id: $id) { ${ALGORITHM} } }`,
  algorithmVersions: `query ($id: ID!) { algorithmVersions(id: $id) { ${VERSION} } }`,
  algorithmCode: `query ($id: ID!, $version: Int!) { algorithmCode(id: $id, version: $version) { ${VERSION} code } }`,
  checkAlgorithm:
    "query ($code: String!) { checkAlgorithm(code: $code) { code message line column endLine endColumn name } }",
  paper: `query ($link: String!) { paper(link: $link) { ${PAPER} } }`,
  publication: `query ($id: ID!) { publication(id: $id) { ${PUBLICATION} } }`,
  publicationRequests: `{ publicationRequests { ${PUBLICATION} algorithmId algorithmName algorithmDescription ownerName ownerEmail } }`,
  sharing:
    "query ($kind: Shareable!, $id: ID!) { sharing(kind: $kind, id: $id) { visibility emails } }",
};

export interface Usage {
  used: number;
  /** null for admins, who have no limits */
  limit: number | null;
}

export interface Limits {
  maxAccounts: number;
  maxScenarios: number;
  maxAlgorithms: number;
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
  maxAlgorithms: number | null;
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
  algorithms: Usage;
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
  openWithArta: `mutation ($input: ArtaInput!) {
    openWithArta(input: $input) { login { accessToken } ticket email } }`,
  connectArta: `mutation ($ticket: String!, $password: String!) {
    connectArta(ticket: $ticket, password: $password) { accessToken } }`,
  disconnectLogin:
    "mutation ($provider: String!) { disconnectLogin(provider: $provider) }",
  logOut: "mutation { logOut }",
  closeTip: "mutation ($tip: String!) { closeTip(tip: $tip) }",
  showAllTips: "mutation { showAllTips }",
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
  createAlgorithm: `mutation ($input: NewAlgorithmInput!) {
    createAlgorithm(input: $input) { ${ALGORITHM} } }`,
  saveAlgorithmVersion: `mutation ($id: ID!, $input: VersionInput!) {
    saveAlgorithmVersion(id: $id, input: $input) { ${ALGORITHM} } }`,
  updateAlgorithm: `mutation ($id: ID!, $input: AlgorithmInput!) {
    updateAlgorithm(id: $id, input: $input) { ${ALGORITHM} } }`,
  deleteAlgorithm: "mutation ($id: ID!) { deleteAlgorithm(id: $id) }",
  askToPublish: `mutation ($id: ID!, $paper: PaperInput!) {
    askToPublish(id: $id, paper: $paper) { ${PUBLICATION} } }`,
  giveUpPublishing: "mutation ($id: ID!) { giveUpPublishing(id: $id) }",
  decidePublication: `mutation ($requestId: ID!, $approved: Boolean!, $reason: String!) {
    decidePublication(requestId: $requestId, approved: $approved, reason: $reason) { id } }`,
  share: `mutation ($kind: Shareable!, $id: ID!, $input: SharingInput!) {
    share(kind: $kind, id: $id, input: $input) { visibility emails } }`,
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
