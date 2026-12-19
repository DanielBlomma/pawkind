import { draftPartNames, type DraftParts } from "./draftParts";

/** The state of the AI draft of a campaign in the API (B-28). parts is the AI draft, only for ai_ready. */
export interface AiDraft {
  state: "in_progress" | "ai_ready" | "template";
  parts: DraftParts | null;
}

const states: readonly unknown[] = ["in_progress", "ai_ready", "template"];

/** True only for a complete answer, so that a bad answer is an error and never reaches the editor. */
export function isAiDraft(value: unknown): value is AiDraft {
  if (typeof value !== "object" || value === null) return false;
  const { state, parts } = value as Record<string, unknown>;
  if (!states.includes(state)) return false;
  if (state !== "ai_ready") return parts === null;
  const data = parts as Record<string, unknown> | null;
  return typeof data === "object" && data !== null && draftPartNames.every((name) => typeof data[name] === "string");
}
