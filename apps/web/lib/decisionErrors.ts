// "cause": no type of help (B-66). "translating": the translation runs. "demoStorage": the demo store did not keep it.
export type DecisionError = "invalid" | "notInQueue" | "incomplete" | "notFound" | "denied" | "unavailable" | "cause" | "translating" | "demoStorage";
export type DecisionResult = "ok" | DecisionError;

const details: Record<string, DecisionError> = {
  "Type of help required": "cause",
  "Not in the review queue": "notInQueue",
  "The campaign is not complete": "incomplete",
  "The translation is in progress": "translating",
};

/** The error of a decision from the answer of the API. */
export async function errorOf(response: Response): Promise<DecisionError> {
  const body = await response.json().catch(() => null);
  if (response.status === 422) return details[body?.detail] === "cause" ? "cause" : "invalid";
  if (response.status === 404) return "notFound";
  if (response.status === 401 || response.status === 403) return "denied";
  if (response.status !== 409) return "unavailable";
  return details[body?.detail] ?? "unavailable";
}
