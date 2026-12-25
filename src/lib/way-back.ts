import { router, usePathname } from "expo-router";
import { useEffect } from "react";

/** The pages opened since the login, the last one at the end */
let visited: string[] = [];

/** The list, or the page, that each page is inside of. The sections are in none. */
export function parentOf(
  path: string
): "/" | "/scenarios" | "/algorithms" | "/account" | null {
  if (/^\/(runs|compare)(\/|$)/.test(path)) return "/";
  if (/^\/scenarios\/./.test(path)) return "/scenarios";
  if (/^\/algorithms\/./.test(path)) return "/algorithms";
  if (/^\/about(\/|$)/.test(path)) return "/account";
  return null;
}

/** Remembers where people go, while they are logged in. */
export function useVisits() {
  const path = usePathname();
  useEffect(() => {
    if (visited.at(-1) === path) return;
    if (visited.at(-2) === path) visited.pop();
    else visited = [...visited.slice(-30), path];
  }, [path]);
  useEffect(() => () => void (visited = []), []);
}

/**
 * Goes to the page that was open before, and to the list when this one was opened by its
 * address. It never leaves the app. Null in the sections, which have their own buttons.
 */
export function useWayBack(): (() => void) | null {
  const parent = parentOf(usePathname());
  if (!parent) return null;
  return () => {
    if (visited.length > 1 && router.canGoBack()) router.back();
    else router.replace(parent);
  };
}
