import { useSyncExternalStore } from "react";

export type ToastTone = "danger" | "late" | "info";

export interface Toast {
  id: number;
  tone: ToastTone;
  text: string;
  /** How many times it was shown, as the same text doesn't appear twice */
  times: number;
  /** Going away before its time */
  leaving?: boolean;
}

/** More than these would hide the page */
const MOST = 3;
const SHORTEST_MS = 5000;
const LONGEST_MS = 10_000;

let toasts: readonly Toast[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

const change = (next: readonly Toast[]) => {
  toasts = next;
  listeners.forEach((listener) => listener());
};

/** Long enough to be read without hurry. */
export const timeToRead = (text: string): number =>
  Math.min(LONGEST_MS, Math.max(SHORTEST_MS, 3000 + text.length * 60));

/** Short messages that appear over any page and go away by themselves. */
export const toast = {
  show(text: string, tone: ToastTone = "danger") {
    if (toasts.some((one) => one.text === text)) {
      change(
        toasts.map((one) =>
          one.text === text
            ? { ...one, tone, times: one.times + 1, leaving: false }
            : one
        )
      );
      return;
    }
    change([...toasts, { id: ++lastId, tone, text, times: 1 }].slice(-MOST));
  },
  /** When it isn't true anymore, such as when someone tries again. */
  hide(text?: string) {
    if (!toasts.some((one) => one.text === text)) return;
    change(
      toasts.map((one) => (one.text === text ? { ...one, leaving: true } : one))
    );
  },
  remove(id: number) {
    change(toasts.filter((one) => one.id !== id));
  },
  clear() {
    change([]);
  },
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const read = () => toasts;

export const useToasts = () => useSyncExternalStore(subscribe, read, read);
