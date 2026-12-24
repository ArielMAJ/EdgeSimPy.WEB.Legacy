import { useSyncExternalStore } from "react";
import { settings } from "./settings-storage";

/** One choice among a few, which stays in this device. */
export function createPreference<T extends string>(
  key: string,
  options: readonly T[],
  initial: T
) {
  /** undefined until it is read */
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const change = (next: T) => {
    value = next;
    listeners.forEach((listener) => listener());
  };
  settings
    .read(key)
    .catch(() => null)
    .then((saved) => change(options.find((o) => o === saved) ?? initial));

  const get = () => value;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  return {
    get,
    subscribe,
    save: (next: T) => {
      change(next);
      settings.save(key, next).catch(() => null);
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}
