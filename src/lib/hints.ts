import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mutations, queries } from "./api";
import { useSession } from "./session";
import { settings } from "./settings-storage";

const KEY = ["closedTips"];
/** Where they were before being of the account. The first one to log in keeps them */
const BEFORE = "edgesimpy.hidden-hints";

/**
 * The introductions that this person already closed, in any browser. undefined until
 * they are known, so that a closed one doesn't show up for a moment.
 */
export function useHiddenHints(): Set<string> | undefined {
  const { request } = useSession();
  const { data } = useQuery({
    queryKey: KEY,
    staleTime: Infinity,
    queryFn: async () => {
      const { closedTips } = await request<{ closedTips: string[] }>(
        queries.closedTips
      );
      const before = await takeFromBrowser();
      const missing = before.filter((tip) => !closedTips.includes(tip));
      await Promise.all(
        missing.map((tip) => request(mutations.closeTip, { tip }))
      ).catch(() => null);
      return [...closedTips, ...missing];
    },
  });
  return data && new Set(data);
}

async function takeFromBrowser(): Promise<string[]> {
  const text = await settings.read(BEFORE).catch(() => null);
  if (!text) return [];
  await settings.save(BEFORE, "").catch(() => null);
  return text.split(",").filter((tip) => /^[a-z][a-z0-9-]{0,59}$/.test(tip));
}

/** It goes away at once, and the answer of the server isn't waited for. */
export function useHideHint(): (tip: string) => void {
  const { request } = useSession();
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: (tip: string) => request(mutations.closeTip, { tip }),
  });
  return (tip) => {
    queryClient.setQueryData<string[]>(KEY, (closed = []) => [...closed, tip]);
    mutate(tip);
  };
}

export function useShowAllHints() {
  const { request } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => request(mutations.showAllTips),
    onSuccess: () => queryClient.setQueryData(KEY, []),
  });
}
