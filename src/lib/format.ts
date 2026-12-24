import i18n from "@/i18n";

type Counted =
  "credit" | "simulation" | "scenario" | "server" | "user" | "service";

/** "1 scenario", "2 scenarios" */
export const counted = (amount: number, what: Counted): string =>
  i18n.t(`count.${what}`, { count: amount });

/** "76.3" or "76,3", without separating thousands */
export const number = (value: number): string =>
  value.toLocaleString(i18n.language, { useGrouping: false });

/** The time today, and the day and month before that. */
export function shortDate(iso: string): string {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(i18n.language, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : date.toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "short",
      });
}

export const fullDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(i18n.language);

export const dateAndTime = (iso: string): string =>
  new Date(iso).toLocaleString(i18n.language);
