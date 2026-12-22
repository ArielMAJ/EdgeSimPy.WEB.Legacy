import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PAGE_SIZE,
  Algorithm,
  RunInfo,
  RunStatus,
  ScenarioInfo,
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
    queryFn: async () => {
      const { scenario } = await request<{
        scenario: ScenarioInfo & { downloadUrl: string | null };
      }>(queries.scenario, { id });
      const content = scenario.downloadUrl
        ? parseScenario(await downloadText(scenario.downloadUrl))
        : {};
      return { info: scenario, content };
    },
  });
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
      state.data?.some((run) => isActive(run.status)) ? REFRESH_MS : false,
  });
}

export function useRun(id: string) {
  const { request } = useSession();
  return useQuery({
    queryKey: ["run", id],
    queryFn: async () =>
      (await request<{ run: RunInfo }>(queries.run, { id })).run,
    refetchInterval: ({ state }) =>
      !state.data ||
      isActive(state.data.status) ||
      state.data.status === "created"
        ? REFRESH_MS
        : false,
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
      for (const algorithm of algorithms) {
        const { createRun } = await request<{ createRun: { id: string } }>(
          mutations.createRun,
          { input: { ...settings, algorithm } }
        );
        ids.push(createRun.id);
      }
      for (const id of ids) {
        // Where the server only answers at the end, this can take minutes
        request(mutations.startRun, { id })
          .catch(() => null)
          .finally(() => {
            queryClient.invalidateQueries({ queryKey: ["runs"] });
            queryClient.invalidateQueries({ queryKey: ["run", id] });
          });
      }
      return ids;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["runs"] }),
  });
}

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
