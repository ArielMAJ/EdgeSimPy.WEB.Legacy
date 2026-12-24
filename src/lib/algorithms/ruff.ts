import type { Problem } from "@/components/code/types";

/** Only the web can run Ruff. The server still checks what matters. */
export const lint = async (_code: string): Promise<Problem[]> => [];
export const format = async (code: string): Promise<string> => code;
