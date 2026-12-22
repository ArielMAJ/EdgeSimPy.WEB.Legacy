import { useSyncExternalStore } from "react";
import { settings } from "./settings-storage";

const KEY = "edgesimpy.hidden-hints";

/** Introductions the person already closed. undefined until they are read. */
let hidden: Set<string> | undefined;
const listeners = new Set<() => void>();

const change = (next: Set<string>) => {
  hidden = next;
  listeners.forEach((listener) => listener());
};

settings.read(KEY).then(
  (text) => change(new Set(text ? text.split(",") : [])),
  () => change(new Set())
);

const save = (next: Set<string>) => {
  change(next);
  settings.save(KEY, [...next].join(",")).catch(() => null);
};

export const hideHint = (id: string) => save(new Set([...(hidden ?? []), id]));
export const showAllHints = () => save(new Set());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useHiddenHints = () =>
  useSyncExternalStore(subscribe, () => hidden);
