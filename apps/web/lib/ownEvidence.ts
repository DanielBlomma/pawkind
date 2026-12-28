import type { EvidenceFileError } from "./evidenceFile";
import { evidenceOnItsWay } from "./evidenceOnItsWay";
import { ownPath } from "./ownCampaign";

const evidencePath = (shelterId: string, id: string) => `/api${ownPath(shelterId, id)}/evidence`;

/** conflict: the API has another file, or the campaign is sent. refused: the API cannot keep it. unknown: no sure answer. */
export type EvidenceResult = "saved" | "refused" | "conflict" | "unknown";

/** The state on the draft page. missing: the API has no file. unclear: the API did not tell if it has the file. */
export type EvidenceState = "checking" | "missing" | "unclear" | "saving" | EvidenceResult | EvidenceFileError;

/** Sends the file. The same file again, after a lost answer, is safe. Without a sure answer, the file stays on its way. */
export async function uploadEvidence(shelterId: string, id: string, file: File): Promise<EvidenceResult> {
  evidenceOnItsWay.set(id, file);
  const body = new FormData();
  body.append("file", file);
  // No network gives no answer.
  const response = await fetch(evidencePath(shelterId, id), { method: "PUT", body }).catch(() => null);
  const result = resultOf(response?.status);
  if (result !== "unknown") evidenceOnItsWay.delete(id);
  return result;
}

function resultOf(status?: number): EvidenceResult {
  if (status === 204) return "saved";
  if (status === 409) return "conflict";
  return status && [413, 415, 422].includes(status) ? "refused" : "unknown";
}

/** Asks the API if it has the file. */
export async function evidenceStatus(shelterId: string, id: string): Promise<"saved" | "missing" | "unclear"> {
  try {
    const response = await fetch(`${evidencePath(shelterId, id)}/status`);
    const { saved } = (await response.json()) as { saved?: unknown };
    if (!response.ok || typeof saved !== "boolean") return "unclear";
    return saved ? "saved" : "missing";
  } catch {
    return "unclear"; // No network, or no JSON.
  }
}
