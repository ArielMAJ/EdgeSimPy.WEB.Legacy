import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import { useSomeHave } from "@/lib/data";

/** For the pages that make no sense while emails are turned off. */
export function OnlyWithEmails({ children }: { children: ReactNode }) {
  const emails = useSomeHave("emails");
  if (emails === undefined) return null;
  return emails ? <>{children}</> : <Redirect href="/login" />;
}
