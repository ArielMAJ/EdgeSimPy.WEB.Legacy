/** "1 scenario", "2 scenarios" */
export const counted = (amount: number, noun: string, many = `${noun}s`) =>
  `${amount} ${Math.abs(amount) === 1 ? noun : many}`;

/** The time today, and the day and month before that. */
export function shortDate(iso: string): string {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
