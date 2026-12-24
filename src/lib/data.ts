import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  PAGE_SIZE,
  AccountUsage,
  Algorithm,
  ApiError,
  CreditChange,
  CurrentUser,
  Feature,
  FeatureRules,
  Grant,
  Limits,
  LimitsInUse,
  Person,
  RunInfo,
  RunStatus,
  ScenarioInfo,
  graphql,
  mutations,
  queries,
} from "./api";
import { byteLength, downloadText, uploadText } from "./files";
import { parseScenario } from "./scenario/json";
import { Scenario, countItems } from "./scenario/types";
import { useSession } from "./session";
import type { Trace } from "./trace";

const REFRESH_MS = 2000;
export const isActive = (status: RunStatus) =>
  status === "queued" || status === "running";

/** A run that was just created is about to start. After a while, it never will. */
const isChanging = ({ status, createdAt }: RunInfo) =>
  isActive(status) ||
  (status === "created" && Date.now() - Date.parse(createdAt) < 60_000);

/** Lists come in pages, as the services limit the size of an answer. */
async function readAll<T>(
  readPage: (offset: number) => Promise<T[]>
): Promise<T[]> {
  const items: T[] = [];
  for (;;) {
    const page = await readPage(items.length);
    items.push(...page);
    if (page.length < PAGE_SIZE) return items;
  }
}

export function useScenarios() {
  const { request } = useSession();
  return useQuery({
    queryKey: ["scenarios"],
    queryFn: () =>
      readAll(async (offset) => {
        const page = await request<{ scenarios: ScenarioInfo[] }>(
          queries.scenarios,
          { offset }
        );
        return page.scenarios;
      }),
  });
}

export function useScenarioFile(id: string | undefined) {
  const { request } = useSession();
  return useQuery({
    queryKey: ["scenario", id],
    enabled: !!id,
    // What is being edited must not change underneath
    staleTime: Infinity,
    gcTime: 0,
    queryFn: () => readScenario(request, id!),
  });
}

/** To draw it in a list or before simulating, so it can be from some minutes ago. */
export function useScenarioPicture(info: ScenarioInfo | undefined) {
  const { request } = useSession();
  return useQuery({
    // Drawn again when it was changed
    queryKey: ["scenarioPicture", info?.id, info?.updatedAt],
    enabled: !!info,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => (await readScenario(request, info!.id)).content,
  });
}

async function readScenario(
  request: ReturnType<typeof useSession>["request"],
  id: string
) {
  const { scenario } = await request<{
    scenario: ScenarioInfo & { downloadUrl: string | null };
  }>(queries.scenario, { id });
  const content = scenario.downloadUrl
    ? parseScenario(await downloadText(scenario.downloadUrl))
    : {};
  return { info: scenario, content };
}

export function useSaveScenario() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (draft: {
      id?: string;
      name: string;
      description: string;
      content: Scenario;
    }) => {
      const input = { name: draft.name.trim(), description: draft.description };
      let id = draft.id;
      let uploadUrl: string;
      if (id) {
        await request(mutations.updateScenario, { id, input });
        ({ uploadUrl } = (
          await request<{ replaceScenarioFile: { uploadUrl: string } }>(
            mutations.replaceScenarioFile,
            { id }
          )
        ).replaceScenarioFile);
      } else {
        const { createScenario } = await request<{
          createScenario: { scenario: { id: string }; uploadUrl: string };
        }>(mutations.createScenario, { input });
        id = createScenario.scenario.id;
        uploadUrl = createScenario.uploadUrl;
      }
      const text = JSON.stringify(draft.content);
      try {
        await uploadText(uploadUrl, text);
        await request(mutations.completeScenario, {
          id,
          sizeBytes: byteLength(text),
          counts: countItems(draft.content),
        });
      } catch (error) {
        // Without a file, a new scenario would only be clutter
        if (!draft.id) {
          await request(mutations.deleteScenario, { id }).catch(() => null);
        }
        throw error;
      }
      return id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["scenarios"] }),
  });
}

export function useDeleteScenario() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(mutations.deleteScenario, { id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["scenarios"] }),
  });
}

/** What the account uses, and how much it can */
export function useUsage() {
  const { request } = useSession();
  return useQuery({
    queryKey: ["usage"],
    queryFn: async () =>
      (await request<{ usage: AccountUsage }>(queries.usage)).usage,
  });
}

/** Of the account or, for admins, of someone else */
export function useCreditHistory(personId?: string) {
  const { request } = useSession();
  return useQuery({
    queryKey: ["creditHistory", personId ?? "own"],
    queryFn: async () =>
      (
        await request<{ creditHistory: CreditChange[] }>(
          personId ? queries.creditHistoryOf : queries.creditHistory,
          personId ? { personId } : {}
        )
      ).creditHistory,
  });
}

const PEOPLE_AT_ONCE = 50;

/** Accounts found by name, email or number, for admins */
export function usePeople(search: string, enabled = true) {
  const { request } = useSession();
  return useInfiniteQuery({
    queryKey: ["people", search],
    enabled,
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    getNextPageParam: (last: Person[], pages: Person[][]) =>
      last.length < PEOPLE_AT_ONCE ? null : pages.length * PEOPLE_AT_ONCE,
    queryFn: async ({ pageParam: offset }) =>
      (await request<{ people: Person[] }>(queries.people, { search, offset }))
        .people,
  });
}

export function useGiveCredits() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gift: { personId: string; amount: number }) =>
      (await request<{ giveCredits: number }>(mutations.giveCredits, gift))
        .giveCredits,
    onSuccess: () =>
      Promise.all(
        ["people", "creditHistory", "usage"].map((name) =>
          queryClient.invalidateQueries({ queryKey: [name] })
        )
      ),
  });
}

export function useCurrentUser() {
  const { request } = useSession();
  return useQuery({
    queryKey: ["currentUser"],
    queryFn: async () =>
      (await request<{ currentUser: CurrentUser }>(queries.currentUser))
        .currentUser,
  });
}

/** How long a page that stays open takes to notice that a feature was changed */
const NOTICE_FEATURES_MS = 30_000;

/**
 * Whether some people have a feature, for who didn't log in. Undefined until it is known,
 * and off when it can't be.
 */
export function useSomeHave(feature: "emails"): boolean | undefined {
  const active = useQuery({
    queryKey: ["activeFeatures"],
    refetchInterval: NOTICE_FEATURES_MS,
    queryFn: async () =>
      (await graphql<{ activeFeatures: string[] }>(queries.activeFeatures))
        .activeFeatures,
  });
  if (active.data) return active.data.includes(feature);
  return active.isError ? false : undefined;
}

/** All of them, for admins */
export function useFeatures() {
  const { request } = useSession();
  return useQuery({
    queryKey: ["features"],
    queryFn: async () =>
      (await request<{ features: Feature[] }>(queries.features)).features,
  });
}

export function useFeatureChanges(key: string) {
  const { request } = useSession();
  return useQuery({
    queryKey: ["features", key],
    queryFn: async () =>
      (
        await request<{ featureChanges: Feature[] }>(queries.featureChanges, {
          key,
        })
      ).featureChanges,
  });
}

export function useChangeFeature() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: { key: string; rules: FeatureRules }) =>
      request(mutations.changeFeature, change),
    onSuccess: () =>
      Promise.all(
        ["features", "activeFeatures", "currentUser"].map((name) =>
          queryClient.invalidateQueries({ queryKey: [name] })
        )
      ),
  });
}

/** Limits and people, for admins */
export function useAdmin() {
  const { request } = useSession();
  return useQuery({
    queryKey: ["admin"],
    queryFn: () =>
      request<{ limits: LimitsInUse; grants: Grant[] }>(queries.admin),
  });
}

function useAdminMutation<T>(mutation: string) {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: T) =>
      request(mutation, variables as Record<string, unknown>),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export const useChangeLimits = () =>
  useAdminMutation<{ limits: Limits }>(mutations.changeLimits);
export const useSaveGrant = () =>
  useAdminMutation<{ grant: Omit<Grant, "id"> }>(mutations.saveGrant);
export const useDeleteGrant = () =>
  useAdminMutation<{ id: string }>(mutations.deleteGrant);

export function useAlgorithms() {
  const { request } = useSession();
  return useQuery({
    queryKey: ["algorithms"],
    staleTime: Infinity,
    queryFn: async () =>
      (await request<{ algorithms: Algorithm[] }>(queries.algorithms))
        .algorithms,
  });
}

export function useRuns() {
  const { request } = useSession();
  return useQuery({
    queryKey: ["runs"],
    queryFn: () =>
      readAll(
        async (offset) =>
          (await request<{ runs: RunInfo[] }>(queries.runs, { offset })).runs
      ),
    refetchInterval: ({ state }) =>
      state.data?.some(isChanging) ? REFRESH_MS : false,
  });
}

export function useRun(id: string) {
  const { request } = useSession();
  return useQuery({
    queryKey: ["run", id],
    queryFn: async () =>
      (await request<{ run: RunInfo }>(queries.run, { id })).run,
    refetchInterval: ({ state }) =>
      !state.data || isChanging(state.data) ? REFRESH_MS : false,
  });
}

export function useTrace(run: RunInfo | undefined) {
  const { request } = useSession();
  return useQuery({
    queryKey: ["trace", run?.id],
    enabled: run?.status === "succeeded",
    staleTime: Infinity,
    queryFn: async () => {
      const { run: files } = await request<{ run: { traceUrl: string } }>(
        queries.runFiles,
        { id: run!.id }
      );
      return JSON.parse(await downloadText(files.traceUrl)) as Trace;
    },
  });
}

/** Creates one run per algorithm and starts them without waiting for the end. */
export function useStartRuns() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      algorithms,
      ...settings
    }: {
      scenarioId: string;
      algorithms: string[];
      maxSteps: number;
      seed: number;
      stopWhenPlaced: boolean;
    }) => {
      const ids: string[] = [];
      try {
        for (const algorithm of algorithms) {
          const { createRun } = await request<{ createRun: { id: string } }>(
            mutations.createRun,
            { input: { ...settings, algorithm } }
          );
          ids.push(createRun.id);
        }
      } catch (error) {
        // Either all or none, so that trying again doesn't leave copies behind
        await Promise.allSettled(
          ids.map((id) => request(mutations.deleteRun, { id }))
        );
        throw error;
      }
      // Where the server only answers at the end, this can take minutes. What it
      // refuses at once, such as when a limit was reached, is worth showing.
      const refused = await Promise.race([
        Promise.all(
          ids.map((id) =>
            request(mutations.startRun, { id }).then(
              () => null,
              (error: Error) => error
            )
          )
        ).then((results) => {
          queryClient.invalidateQueries();
          return results.find((result) => isRefusal(result)) ?? null;
        }),
        new Promise<null>((resolve) => setTimeout(resolve, 2500, null)),
      ]);
      if (refused) throw refused;
      return ids;
    },
    onSettled: () =>
      Promise.all(
        ["runs", "usage", "creditHistory"].map((name) =>
          queryClient.invalidateQueries({ queryKey: [name] })
        )
      ),
  });
}

const isRefusal = (error: Error | null) =>
  error instanceof ApiError &&
  ["LIMIT_REACHED", "NO_CREDITS", "TOO_MANY_REQUESTS"].includes(error.code);

export function useStartRun() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(mutations.startRun, { id }),
    onSettled: (_data, _error, id) =>
      queryClient.invalidateQueries({ queryKey: ["run", id] }),
  });
}

export function useDeleteRun() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(mutations.deleteRun, { id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["runs"] }),
  });
}
