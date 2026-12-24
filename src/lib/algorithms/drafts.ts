import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { settings } from "@/lib/settings-storage";

interface Draft {
  /** The version it was changed from */
  version: number;
  code: string;
}

const keyOf = (id: string) => `edgesimpy.draft.${id}`;
// What phones have for this is only for small things
const CAN_KEEP = Platform.OS === "web";

export async function keepDraft(id: string, draft: Draft | null) {
  if (!CAN_KEEP) return;
  await settings
    .save(keyOf(id), draft ? JSON.stringify(draft) : "")
    .catch(() => null);
}

/** What wasn't saved the last time. Undefined until it is read, and null for none. */
export function useDraft(id: string): Draft | null | undefined {
  const [draft, setDraft] = useState<Draft | null>();
  useEffect(() => {
    if (!CAN_KEEP) {
      setDraft(null);
      return;
    }
    settings
      .read(keyOf(id))
      .then((text) => setDraft(text ? (JSON.parse(text) as Draft) : null))
      .catch(() => setDraft(null));
  }, [id]);
  return draft;
}
