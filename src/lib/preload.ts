import { Platform } from "react-native";

/** The pages reached from the menu and from the first page. */
const PAGES = [
  () => import("@/app/(app)/index"),
  () => import("@/app/(app)/scenarios/index"),
  () => import("@/app/(app)/runs/new"),
  () => import("@/app/(app)/runs/[id]"),
  () => import("@/app/(app)/scenarios/[id]"),
  () => import("@/app/(app)/algorithms/index"),
  () => import("@/app/(app)/algorithms/new"),
  () => import("@/app/(app)/guide"),
  () => import("@/app/(app)/account"),
  () => import("@/app/(app)/about"),
];

/**
 * On the web each page is a file of its own. This gets them one by one after the current
 * page is ready, so that opening another doesn't wait.
 */
export function preloadPages(): () => void {
  if (Platform.OS !== "web") return () => undefined;
  let stopped = false;
  const timer = setTimeout(async () => {
    for (const load of PAGES) {
      if (stopped) return;
      // Without it, the page loads when it is opened
      await load().catch(() => null);
    }
  }, 500);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
