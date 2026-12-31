/** What the API says about the campaign or the shelter of a path. "no-answer": the API failed, so nobody knows. */
export type PathState = "known" | "not-found" | "no-answer";

/** The state of a read of the API: "not-found" for 404, and null when the API failed (lib/apiGet.ts). */
export function pathState(read: object | "not-found" | null): PathState {
  if (read === null) return "no-answer";
  return read === "not-found" ? "not-found" : "known";
}
